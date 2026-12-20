import numpy as np
import pandas as pd
import pytest
from app.scientific_cv import repeated_oof_predictions

@pytest.fixture
def dataset():
    x = pd.DataFrame({
        "polymer": ["PEEK", "PPS", "PEEK", "PA", "PPS", "PA"] * 2,
        "temperature": [320, 330, 340, 350, 360, 370, 325, 335, 345, 355, 365, 375],
    })
    y = pd.Series([1.2, 1.4, 1.3, 1.7, 1.8, 1.9, 1.25, 1.45, 1.55, 1.75, 1.85, 1.95])
    groups = pd.Series([f"specimen-{i // 2}" for i in range(12)])
    return x, y, groups

def tiny_model():
    return {"n_estimators": 8, "num_leaves": 3}

def test_group_isolation_and_oof_once_per_repeat(dataset):
    x, y, groups = dataset
    pred, diag = repeated_oof_predictions(x, y, groups=groups, n_splits=3, repeats=3,
                                          random_seed=17, model_kwargs=tiny_model())
    assert diag["grouped"] is True
    assert diag["group_split_method"] == "randomized_balanced_group_partitions"
    assert len(pred) == len(x) * 3
    pred = pred.assign(group=groups.iloc[pred.row_index].to_numpy())
    for _, repeat_part in pred.groupby("repeat"):
        assert len(repeat_part) == len(x)
        assert repeat_part.row_index.nunique() == len(x)
        assert set(repeat_part.row_index) == set(range(len(x)))
        # Each group belongs to exactly one validation fold in each repeat.
        assert repeat_part.groupby("group")["fold"].nunique().max() == 1

def test_group_repeats_are_reproducible_and_vary_when_feasible(dataset):
    x, y, groups = dataset
    first, _ = repeated_oof_predictions(x, y, groups=groups, n_splits=3, repeats=4,
                                        random_seed=123, model_kwargs=tiny_model())
    second, _ = repeated_oof_predictions(x, y, groups=groups, n_splits=3, repeats=4,
                                         random_seed=123, model_kwargs=tiny_model())
    pd.testing.assert_frame_equal(first, second)
    first = first.assign(group=groups.iloc[first.row_index].to_numpy())
    signatures = []
    for _, part in first.groupby("repeat"):
        signatures.append(tuple(sorted(tuple(sorted(group_values)) for _, group_values in
                                       part.groupby("fold")["group"].apply(list).items())))
    assert len(set(signatures)) == len(signatures)

def test_uneven_group_sizes_remain_indivisible_and_all_folds_nonempty():
    from app.scientific_cv import _repeated_group_splits
    groups = pd.Series(["large"] * 10 + ["g1", "g2", "g3", "g4", "g5"])
    repeats = _repeated_group_splits(groups, n_splits=3, repeats=2, random_seed=71)
    for splits in repeats:
        validation_rows = np.concatenate([valid for _, valid in splits])
        assert sorted(validation_rows.tolist()) == list(range(len(groups)))
        assert len(np.unique(validation_rows)) == len(groups)
        for train_idx, valid_idx in splits:
            assert len(train_idx) > 0 and len(valid_idx) > 0
            assert set(groups.iloc[train_idx]).isdisjoint(set(groups.iloc[valid_idx]))

def test_group_partition_can_repeat_when_partition_space_is_limited():
    x = pd.DataFrame({"x": np.arange(4, dtype=float)})
    y = pd.Series([1.0, 2.0, 3.0, 4.0])
    groups = pd.Series(["a", "b", "c", "d"])
    pred, _ = repeated_oof_predictions(x, y, groups=groups, n_splits=4, repeats=3,
                                       random_seed=9, model_kwargs=tiny_model())
    assert len(pred) == len(x) * 3
    for _, part in pred.groupby("repeat"):
        assert part.row_index.nunique() == len(x)

def test_ungrouped_oof_once_per_repeat_and_reproducible(dataset):
    x, y, _ = dataset
    first, diag = repeated_oof_predictions(x, y, n_splits=3, repeats=2,
                                           random_seed=44, model_kwargs=tiny_model())
    second, _ = repeated_oof_predictions(x, y, n_splits=3, repeats=2,
                                         random_seed=44, model_kwargs=tiny_model())
    pd.testing.assert_frame_equal(first, second)
    assert diag["group_split_method"] == "shuffled_kfold"
    for _, part in first.groupby("repeat"):
        assert len(part) == len(x) and part.row_index.nunique() == len(x)

def test_q90_is_diagnostic_not_conformal(dataset):
    x, y, _ = dataset
    _, diag = repeated_oof_predictions(x, y, n_splits=3, repeats=1, model_kwargs=tiny_model())
    assert diag["coverage_guarantee"] is False
    assert diag["interval_method"] == "not_provided"
    assert "not Conformal Prediction" in diag["q90_interpretation"]

@pytest.mark.parametrize("kwargs,match", [
    ({"repeats": 0}, "repeats"), ({"repeats": -1}, "repeats"), ({"repeats": 1.5}, "repeats"),
    ({"n_splits": 1}, "n_splits"), ({"n_splits": 99}, "n_splits"), ({"n_splits": 2.5}, "n_splits"),
    ({"random_seed": -1}, "random_seed"), ({"random_seed": 1.5}, "random_seed"),
    ({"random_seed": 2**32}, "random_seed"),
])
def test_invalid_parameters(dataset, kwargs, match):
    x, y, _ = dataset
    with pytest.raises(ValueError, match=match):
        repeated_oof_predictions(x, y, model_kwargs=tiny_model(), **kwargs)

def test_abnormal_data_inputs(dataset):
    x, y, groups = dataset
    with pytest.raises(ValueError, match="lengths differ"):
        repeated_oof_predictions(x, y.iloc[:-1], n_splits=3, model_kwargs=tiny_model())
    null_y = y.copy(); null_y.iloc[0] = np.nan
    with pytest.raises(ValueError, match="finite"):
        repeated_oof_predictions(x, null_y, n_splits=3, model_kwargs=tiny_model())
    bad_y = y.copy(); bad_y.iloc[0] = np.inf
    with pytest.raises(ValueError, match="finite"):
        repeated_oof_predictions(x, bad_y, n_splits=3, model_kwargs=tiny_model())
    bad_x = x.copy(); bad_x["temperature"] = bad_x["temperature"].astype(float); bad_x.loc[0, "temperature"] = np.inf
    with pytest.raises(ValueError, match="infinite"):
        repeated_oof_predictions(bad_x, y, n_splits=3, model_kwargs=tiny_model())
    bad_groups = groups.copy(); bad_groups.iloc[0] = None
    with pytest.raises(ValueError, match="null"):
        repeated_oof_predictions(x, y, groups=bad_groups, n_splits=3, model_kwargs=tiny_model())
    with pytest.raises(ValueError, match="distinct groups"):
        repeated_oof_predictions(x, y, groups=pd.Series(["one"] * len(x)), n_splits=2, model_kwargs=tiny_model())
    with pytest.raises(ValueError, match="exceed"):
        repeated_oof_predictions(x, y, groups=groups, n_splits=7, model_kwargs=tiny_model())
