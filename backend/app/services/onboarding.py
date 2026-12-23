"""Sample tasks that show how a task gathers a trail of thoughts.

Every new account starts with WORK_SAMPLE. HABIT_SAMPLE is optional: the user
adds it from Settings. Both are ordinary tasks, so they can be edited,
completed or deleted like any other. Aster never sees them (see
build_task_context), so a made-up story is not taken for the user's own.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models.goal import ChecklistItem, Goal, GoalChecklist, GoalLog
from app.models.user import User


@dataclass(frozen=True)
class Thought:
    text: str
    soulful: bool | None = None  # "Does this still feel meaningful?"; None is Unsure


@dataclass(frozen=True)
class Checklist:
    title: str
    items: tuple[tuple[str, bool], ...]  # (text, ticked)


@dataclass(frozen=True)
class Sample:
    title: str
    notes: str
    trail: tuple[Thought | Checklist, ...]  # oldest first


WORK_SAMPLE = Sample(
    title="Sample: Prepare Friday's project update",
    notes=(
        "This is an example to show how Stratosphere works. Open it to see the trail of "
        "thoughts behind the task, and delete it whenever you like."
    ),
    trail=(
        Thought("This feels too big to start. What does the team actually need to know?"),
        Thought(
            "It comes down to three things: what we finished, what is blocked, and what we "
            "need decided.",
            True,
        ),
        Checklist(
            "What the update needs",
            (
                ("List what we finished this week", True),
                ("Get the sales numbers", False),
                ("Write down the decision we need", False),
            ),
        ),
        Thought(
            "Still waiting on the sales numbers, so I asked for them and will draft the rest "
            "now. Next step: write the 'what we finished' part.",
            True,
        ),
    ),
)

# The day is part of the text: back-dating the entries would put reflections
# the user never wrote into their progress calendar.
HABIT_SAMPLE = Sample(
    title="Sample: Quit smoking, one craving at a time",
    notes=(
        "A made-up story to show how a thought trail can help break a habit. It is not "
        "medical advice: if you want to quit, a doctor or a quit-smoking service can make it "
        "easier. Delete this whenever you like.\n\n"
        "10 a day for 8 years. My daughter asked why I smell of smoke."
    ),
    trail=(
        Thought(
            "Day 1: Threw the pack away. By 11 AM I was angry at everyone. I didn't know how "
            "much of my day was built around this.",
            True,
        ),
        Thought(
            "Day 3: Worst day so far. Headache, no sleep, snapped at my family. I stood outside "
            "the shop for five minutes, then walked home."
        ),
        Thought(
            "Day 5: Noticed a pattern. It's always after tea, after lunch, and after a hard "
            "call. I'm not craving all day. It's three moments.",
            True,
        ),
        Checklist(
            "Day 6: A plan for the three moments",
            (
                ("Swap tea for lemon water", True),
                ("Walk for 10 minutes after lunch", True),
                ("Ask a doctor about nicotine patches", True),
                ("Tell my smoking friends", False),
            ),
        ),
        Thought(
            "Day 12: I smoked one at a party and felt like a failure. Then I wrote down what "
            "happened: late night, drinks, a friend offered. It was one cigarette, not the end."
        ),
        Thought("Day 13: Told my friends I've quit. One of them wants to try too.", True),
        Thought(
            "Day 30: A craving came after a bad call. I waited, walked, and it passed. It used "
            "to decide for me.",
            True,
        ),
        Thought(
            "Day 60: Climbed four floors without stopping. My daughter hugged me and said "
            "nothing about the smell.",
            True,
        ),
    ),
)

SAMPLE_TITLES = (WORK_SAMPLE.title, HABIT_SAMPLE.title)


def add_sample_task(db: Session, user: User, sample: Sample = WORK_SAMPLE) -> Goal:
    """Add a sample to an already flushed user. The caller commits."""
    now = datetime.now(timezone.utc)
    goal = Goal(
        id=uuid4(),
        user_id=user.id,
        title=sample.title,
        notes=sample.notes,
        priority="medium",
        created_at=now - timedelta(minutes=len(sample.trail)),
    )
    db.add(goal)
    # The models have no relationships, so flush parents before their children.
    db.flush()

    for index, entry in enumerate(sample.trail):
        # A minute apart, ending now, so the timeline keeps this order.
        created_at = now - timedelta(minutes=len(sample.trail) - 1 - index)
        if isinstance(entry, Thought):
            db.add(
                GoalLog(
                    user_id=user.id,
                    goal_id=goal.id,
                    completed=False,
                    reflection=entry.text,
                    soulful=entry.soulful,
                    created_at=created_at,
                )
            )
            continue
        checklist = GoalChecklist(
            id=uuid4(),
            user_id=user.id,
            goal_id=goal.id,
            title=entry.title,
            created_at=created_at,
        )
        db.add(checklist)
        db.flush()
        for position, (text, ticked) in enumerate(entry.items):
            db.add(
                ChecklistItem(
                    user_id=user.id,
                    checklist_id=checklist.id,
                    text=text,
                    position=position,
                    created_at=created_at,
                    completed_at=now if ticked else None,
                )
            )
    return goal
