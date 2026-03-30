"""
santa.py - Core Secret Santa Algorithm
Handles the logic for generating valid Secret Santa assignments
"""

import random


def generate_secret_santa(participants: list) -> dict:
    """
    Generate a valid Secret Santa assignment.

    Rules:
    - No participant is assigned to themselves
    - Each participant is assigned exactly one person
    - No duplicate assignments

    Args:
        participants (list): List of participant name strings

    Returns:
        dict: Mapping of giver -> receiver

    Raises:
        ValueError: If less than 2 unique participants are provided
    """
    # Clean and deduplicate participants
    cleaned = list(dict.fromkeys([name.strip() for name in participants if name.strip()]))

    if len(cleaned) < 2:
        raise ValueError("At least 2 unique participants are required.")

    max_attempts = 1000

    for _ in range(max_attempts):
        shuffled = cleaned[:]
        random.shuffle(shuffled)

        # Check that no one is assigned themselves
        if all(cleaned[i] != shuffled[i] for i in range(len(cleaned))):
            return {cleaned[i]: shuffled[i] for i in range(len(cleaned))}

    # Fallback: use Sattolo cycle for guaranteed derangement
    return _sattolo_cycle(cleaned)


def _sattolo_cycle(participants: list) -> dict:
    """
    Sattolo's algorithm - guaranteed to produce a single-cycle permutation
    (i.e., a derangement where no element maps to itself).

    Args:
        participants (list): List of cleaned participant names

    Returns:
        dict: Valid Secret Santa assignment mapping
    """
    items = participants[:]
    n = len(items)

    for i in range(n - 1, 0, -1):
        j = random.randint(0, i - 1)
        items[i], items[j] = items[j], items[i]

    return {participants[i]: items[i] for i in range(n)}


def validate_assignment(assignment: dict) -> bool:
    """
    Validate that a Secret Santa assignment satisfies all constraints.

    Args:
        assignment (dict): The generated assignment mapping

    Returns:
        bool: True if valid, False otherwise
    """
    # No self-assignment
    if any(giver == receiver for giver, receiver in assignment.items()):
        return False

    # All givers appear exactly once
    givers = list(assignment.keys())
    receivers = list(assignment.values())

    if len(set(givers)) != len(givers):
        return False

    if len(set(receivers)) != len(receivers):
        return False

    if set(givers) != set(receivers):
        return False

    return True
