import uuid

import pytest

from app.api.goals import add_habit_sample
from app.models.goal import ChecklistItem, Goal, GoalChecklist, GoalLog
from app.models.user import User
from app.services.onboarding import (
    HABIT_SAMPLE,
    SAMPLE_TITLES,
    WORK_SAMPLE,
    Checklist,
    Thought,
    add_sample_task,
)
from app.services.safety import detect_crisis

BOTH = pytest.mark.parametrize("sample", [WORK_SAMPLE, HABIT_SAMPLE], ids=["work", "habit"])


class FakeDB:
    def __init__(self, existing=None):
        self.rows = []
        self.existing = existing

    def query(self, _model):
        return self

    def filter(self, *_args):
        return self

    def first(self):
        return self.existing

    def add(self, row):
        self.rows.append(row)

    def flush(self):
        pass

    def commit(self):
        pass

    def refresh(self, _row):
        pass

    def of(self, model):
        return [row for row in self.rows if isinstance(row, model)]


def new_user():
    return User(id=uuid.uuid4(), email="new@example.com", name="New")


@BOTH
def test_sample_belongs_to_the_user_and_keeps_its_trail(sample):
    db = FakeDB()
    user = new_user()
    add_sample_task(db, user, sample)

    [goal] = db.of(Goal)
    logs = db.of(GoalLog)
    [checklist] = db.of(GoalChecklist)
    items = db.of(ChecklistItem)
    assert goal.title in SAMPLE_TITLES
    assert all(row.user_id == user.id for row in db.rows)
    assert [log.reflection for log in logs] == [
        entry.text for entry in sample.trail if isinstance(entry, Thought)
    ]
    assert {log.goal_id for log in logs} == {goal.id} == {checklist.goal_id}
    assert [item.position for item in items] == list(range(len(items)))
    assert {item.checklist_id for item in items} == {checklist.id}


@BOTH
def test_trail_is_in_order_after_the_task(sample):
    db = FakeDB()
    add_sample_task(db, new_user(), sample)
    entries = [row for row in db.rows if isinstance(row, GoalLog | GoalChecklist)]
    times = [db.of(Goal)[0].created_at] + [entry.created_at for entry in entries]
    assert len(entries) == len(sample.trail)
    assert times == sorted(set(times))


@BOTH
def test_sample_text_fits_the_app_and_never_trips_the_crisis_check(sample):
    assert len(sample.title) <= 200 and len(sample.notes) <= 2000
    for entry in sample.trail:
        texts = [entry.text] if isinstance(entry, Thought) else [t for t, _ in entry.items]
        assert all(detect_crisis(text) is None for text in texts)
        assert not isinstance(entry, Checklist) or len(entry.title) <= 200


def test_habit_sample_is_added_on_request():
    db = FakeDB()
    goal = add_habit_sample(new_user(), db)
    assert goal.title == HABIT_SAMPLE.title
    assert db.of(Goal) == [goal]


def test_habit_sample_is_not_added_twice():
    existing = Goal(id=uuid.uuid4(), title=HABIT_SAMPLE.title)
    db = FakeDB(existing)
    assert add_habit_sample(new_user(), db) is existing
    assert db.rows == []
