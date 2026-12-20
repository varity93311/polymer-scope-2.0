"""Fold-local tabular CV with sample-level repeated OOF diagnostics.

The pooled CV residual q90 is descriptive only; it is NOT conformal prediction.
"""
from __future__ import annotations
from numbers import Integral
from typing import Any
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import KFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

def make_estimator(frame: pd.DataFrame, *, random_state: int, n_estimators: int=240,
                   learning_rate: float=0.04, num_leaves: int=15) -> Pipeline:
    categorical=list(frame.select_dtypes(include=["object","category","bool","string"]).columns)
    numeric=[c for c in frame.columns if c not in categorical]
    transformers=[]
    if numeric:
        numeric_pipe=Pipeline([("imputer",SimpleImputer(strategy="median",keep_empty_features=True)),("scale",StandardScaler())])
        transformers.append(("numeric",numeric_pipe,numeric))
    if categorical:
        categorical_pipe=Pipeline([("imputer",SimpleImputer(strategy="most_frequent")),("onehot",OneHotEncoder(handle_unknown="ignore",sparse_output=False))])
        transformers.append(("categorical",categorical_pipe,categorical))
    transformer=ColumnTransformer(transformers,remainder="drop",verbose_feature_names_out=False)
    model=LGBMRegressor(objective="regression",n_estimators=n_estimators,learning_rate=learning_rate,
                        num_leaves=num_leaves,random_state=random_state,n_jobs=1,verbosity=-1)
    return Pipeline([("preprocess",transformer),("model",model)])

def _validate_inputs(frame: pd.DataFrame, target: pd.Series, groups: pd.Series | None,
                     n_splits: int, repeats: int) -> tuple[int,int]:
    if not isinstance(frame,pd.DataFrame): raise ValueError("frame must be a pandas DataFrame")
    if not isinstance(target,pd.Series): raise ValueError("target must be a pandas Series")
    if not isinstance(n_splits,Integral) or isinstance(n_splits,bool) or n_splits<2:
        raise ValueError("n_splits must be an integer >= 2")
    if not isinstance(repeats,Integral) or isinstance(repeats,bool) or repeats<1:
        raise ValueError("repeats must be an integer >= 1")
    if frame.empty: raise ValueError("training frame is empty")
    if frame.shape[1]==0: raise ValueError("training frame has no feature columns")
    if frame.columns.has_duplicates: raise ValueError("feature column names must be unique")
    if len(frame)!=len(target): raise ValueError("frame and target lengths differ")
    if not pd.api.types.is_numeric_dtype(target): raise ValueError("target must be numeric")
    if target.isna().any(): raise ValueError("target must contain only finite non-null values")
    try:
        target_values=target.to_numpy(dtype=float)
    except (TypeError,ValueError) as exc:
        raise ValueError("target must contain only finite numeric values") from exc
    if not np.isfinite(target_values).all(): raise ValueError("target must contain only finite non-null values")
    if groups is not None:
        if not isinstance(groups,pd.Series): raise ValueError("groups must be a pandas Series")
        if len(groups)!=len(frame): raise ValueError("groups length differs from frame")
        if groups.isna().any(): raise ValueError("groups must not contain null values")
        unique_groups=int(groups.nunique())
        if unique_groups<2: raise ValueError("at least two distinct groups are required for GroupKFold")
        if n_splits>unique_groups: raise ValueError("n_splits cannot exceed the number of distinct groups")
    if n_splits>len(frame): raise ValueError("n_splits cannot exceed the number of rows")
    # Infinite feature values are not silently converted to missing; NaN remains imputable.
    for col in frame.select_dtypes(include=["number"]).columns:
        if np.isinf(frame[col].to_numpy(dtype=float,na_value=np.nan)).any():
            raise ValueError(f"feature column {col!r} contains infinite values")
    return int(n_splits),int(repeats)

def _canonical_group_partition(group_codes: np.ndarray, fold_ids: np.ndarray, n_splits: int) -> tuple[tuple[int, ...], ...]:
    """Canonical signature independent of arbitrary fold numbering."""
    partitions = []
    for fold in range(n_splits):
        partitions.append(tuple(sorted(int(code) for code in np.unique(group_codes[fold_ids == fold]))))
    return tuple(sorted(partitions))


def _make_group_partition(group_codes: np.ndarray, group_sizes: np.ndarray,
                          n_splits: int, rng: np.random.Generator) -> np.ndarray:
    """Greedily assign whole groups to the currently lightest fold."""
    tie_break = rng.random(len(group_sizes))
    order = sorted(range(len(group_sizes)), key=lambda i: (-int(group_sizes[i]), float(tie_break[i])))
    fold_loads = np.zeros(n_splits, dtype=np.int64)
    group_fold = np.full(len(group_sizes), -1, dtype=np.int64)
    for group_code in order:
        lightest = np.flatnonzero(fold_loads == fold_loads.min())
        fold = int(rng.choice(lightest))
        group_fold[group_code] = fold
        fold_loads[fold] += int(group_sizes[group_code])
    return group_fold[group_codes]


def _repeated_group_splits(groups: pd.Series, n_splits: int, repeats: int,
                           random_seed: int) -> list[list[tuple[np.ndarray, np.ndarray]]]:
    """Build reproducible group-isolated partitions, avoiding repeats when feasible."""
    group_codes, uniques = pd.factorize(groups, sort=False)
    group_sizes = np.bincount(group_codes, minlength=len(uniques))
    seen: set[tuple[tuple[int, ...], ...]] = set()
    all_repeats = []
    for repeat in range(repeats):
        chosen_fold_ids = None
        chosen_signature = None
        # Each attempt has its own deterministic seed. This makes retries reproducible.
        for attempt in range(128):
            seed = int(random_seed) + repeat * 1_000_003 + attempt * 97_409
            rng = np.random.default_rng(seed)
            candidate = _make_group_partition(group_codes, group_sizes, n_splits, rng)
            signature = _canonical_group_partition(group_codes, candidate, n_splits)
            chosen_fold_ids = candidate
            chosen_signature = signature
            if signature not in seen:
                break
        assert chosen_fold_ids is not None and chosen_signature is not None
        seen.add(chosen_signature)
        splits = []
        row_indices = np.arange(len(groups), dtype=np.int64)
        for fold in range(n_splits):
            valid_idx = row_indices[chosen_fold_ids == fold]
            train_idx = row_indices[chosen_fold_ids != fold]
            if len(valid_idx) == 0 or len(train_idx) == 0:
                raise RuntimeError("group partition produced an empty train or validation fold")
            splits.append((train_idx, valid_idx))
        all_repeats.append(splits)
    return all_repeats

def repeated_oof_predictions(frame: pd.DataFrame, target: pd.Series, *, groups: pd.Series | None=None,
                             n_splits: int=5, repeats: int=2, random_seed: int=20261218,
                             model_kwargs: dict[str,Any] | None=None) -> tuple[pd.DataFrame,dict[str,Any]]:
    """Return exactly n_rows predictions per repeat, with fold IDs and optional group isolation."""
    n_splits,repeats=_validate_inputs(frame,target,groups,n_splits,repeats)
    max_seed = int(np.iinfo(np.uint32).max) - (repeats * 100 + n_splits)
    if (not isinstance(random_seed, Integral) or isinstance(random_seed, bool)
            or random_seed < 0 or random_seed > max_seed):
        raise ValueError("random_seed must be a non-negative integer within the supported range")
    output=[]
    grouped_splits = (_repeated_group_splits(groups, n_splits, repeats, int(random_seed))
                      if groups is not None else None)
    for repeat in range(repeats):
        if groups is None:
            splitter = KFold(n_splits=n_splits, shuffle=True, random_state=int(random_seed) + repeat)
            splits = splitter.split(frame, target)
        else:
            splits = grouped_splits[repeat]
        for fold,(train_idx,test_idx) in enumerate(splits,start=1):
            if groups is not None:
                train_groups=set(groups.iloc[train_idx].tolist()); test_groups=set(groups.iloc[test_idx].tolist())
                if train_groups & test_groups: raise RuntimeError("GroupKFold group leakage detected")
            estimator=make_estimator(frame.iloc[train_idx],random_state=random_seed+repeat*100+fold,**(model_kwargs or {}))
            estimator.fit(frame.iloc[train_idx],target.iloc[train_idx])
            predicted=estimator.predict(frame.iloc[test_idx])
            for idx,y_hat in zip(test_idx,predicted):
                y_true=float(target.iloc[idx]); y_pred=float(y_hat)
                output.append({"row_index":int(idx),"repeat":repeat+1,"fold":fold,"y_true":y_true,
                               "y_pred":y_pred,"absolute_error":abs(y_true-y_pred)})
    predictions=pd.DataFrame(output)
    per_repeat=predictions.groupby("repeat")["row_index"].agg(["count","nunique"])
    if not (per_repeat["count"].eq(len(frame)).all() and per_repeat["nunique"].eq(len(frame)).all()):
        raise RuntimeError("each repeat must produce exactly one held-out prediction per input row")
    residual_q90=float(predictions["absolute_error"].quantile(0.90))
    diagnostics={"n_rows":len(frame),"n_splits":n_splits,"n_repeats":repeats,"grouped":groups is not None,
                "predictions_per_repeat":len(frame),"absolute_error_q90_cv_diagnostic_only":residual_q90,
                "group_split_method":"randomized_balanced_group_partitions" if groups is not None else "shuffled_kfold",
                "interval_method":"not_provided","coverage_guarantee":False,
                "q90_interpretation":"pooled repeated-CV residual diagnostic; not Conformal Prediction"}
    return predictions,diagnostics
