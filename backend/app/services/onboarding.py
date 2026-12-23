"""The sample task every new account starts with.

It shows how a task gathers a trail of thoughts: entries and a checklist, from
"too big to start" to a clear next step. It is an ordinary task, so the user
can edit, complete or delete it like any other.
"""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models.goal import ChecklistItem, Goal, GoalChecklist, GoalLog
from app.models.user import User

SAMPLE_TITLE = "Sample: Prepare Friday's project update"
SAMPLE_NOTES = (
    "This is an example to show how Stratosphere works. Open it to see the trail of "
    "thoughts behind the task, and delete it whenever you like."
)
# (minutes ago, text, felt meaningful). Read bottom to top in the timeline.
SAMPLE_THOUGHTS = (
    (4, "This feels too big to start. What does the team actually need to know?", None),
    (
        3,
        "It comes down to three things: what we finished, what is blocked, and what we "
        "need decided.",
        True,
    ),
    (
        1,
        "Still waiting on the sales numbers, so I asked for them and will draft the rest "
        "now. Next step: write the 'what we finished' part.",
        True,
    ),
)
SAMPLE_CHECKLIST_TITLE = "What the update needs"
SAMPLE_CHECKLIST = (
    ("List what we finished this week", True),
    ("Get the sales numbers", False),
    ("Write down the decision we need", False),
)


def add_sample_task(db: Session, user: User) -> None:
    """Add the sample to a new, already flushed user. The caller commits."""
    now = datetime.now(timezone.utc)
    goal = Goal(
        id=uuid4(),
        user_id=user.id,
        title=SAMPLE_TITLE,
        notes=SAMPLE_NOTES,
        priority="medium",
        created_at=now - timedelta(minutes=5),
    )
    db.add(goal)
    # The models have no relationships, so flush parents before their children.
    db.flush()

    for minutes_ago, text, soulful in SAMPLE_THOUGHTS:
        db.add(
            GoalLog(
                user_id=user.id,
                goal_id=goal.id,
                completed=False,
                reflection=text,
                soulful=soulful,
                created_at=now - timedelta(minutes=minutes_ago),
            )
        )

    checklist = GoalChecklist(
        id=uuid4(),
        user_id=user.id,
        goal_id=goal.id,
        title=SAMPLE_CHECKLIST_TITLE,
        created_at=now - timedelta(minutes=2),
    )
    db.add(checklist)
    db.flush()
    for position, (text, done) in enumerate(SAMPLE_CHECKLIST):
        db.add(
            ChecklistItem(
                user_id=user.id,
                checklist_id=checklist.id,
                text=text,
                position=position,
                completed_at=now - timedelta(minutes=1) if done else None,
            )
        )
