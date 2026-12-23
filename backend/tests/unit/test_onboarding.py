import uuid

from app.models.goal import ChecklistItem, Goal, GoalChecklist, GoalLog
from app.models.user import User
from app.services.onboarding import SAMPLE_CHECKLIST, SAMPLE_THOUGHTS, add_sample_task
from app.services.safety import detect_crisis


class FakeDB:
    def __init__(self):
        self.rows = []

    def add(self, row):
        self.rows.append(row)

    def flush(self):
        pass

    def of(self, model):
        return [row for row in self.rows if isinstance(row, model)]


def test_sample_task_belongs_to_the_user_and_has_a_thought_trail():
    db = FakeDB()
    user = User(id=uuid.uuid4(), email="new@example.com", name="New")
    add_sample_task(db, user)

    [goal] = db.of(Goal)
    logs = db.of(GoalLog)
    [checklist] = db.of(GoalChecklist)
    items = db.of(ChecklistItem)
    assert all(row.user_id == user.id for row in db.rows)
    assert goal.title.startswith("Sample:")
    assert len(logs) == len(SAMPLE_THOUGHTS)
    assert {log.goal_id for log in logs} == {goal.id} == {checklist.goal_id}
    assert [item.position for item in items] == list(range(len(SAMPLE_CHECKLIST)))
    assert {item.checklist_id for item in items} == {checklist.id}


def test_thoughts_come_after_the_task_in_order():
    db = FakeDB()
    add_sample_task(db, User(id=uuid.uuid4(), email="new@example.com", name="New"))
    times = [db.of(Goal)[0].created_at] + [log.created_at for log in db.of(GoalLog)]
    assert times == sorted(times)


def test_sample_text_never_trips_the_crisis_check():
    assert all(detect_crisis(text) is None for _, text, _ in SAMPLE_THOUGHTS)
