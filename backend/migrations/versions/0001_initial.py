"""Create the InternKH schema and adopt existing single-instance databases.

Revision ID: 0001_initial
Revises:
"""

from alembic import op
from sqlalchemy import Column, Integer, String, inspect
from sqlmodel import SQLModel

import models  # noqa: F401 - registers SQLModel tables

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    connection = op.get_bind()
    SQLModel.metadata.create_all(connection)

    # The pre-migration application created tables directly. Adopt those files
    # without losing student accounts or their saved listings.
    inspector = inspect(connection)
    legacy_columns = {
        "users": [
            Column("role", String(), nullable=False, server_default="student"),
            Column("token_version", Integer(), nullable=False, server_default="0"),
        ],
        "student_profiles": [Column("university", String(), nullable=True)],
        "internship_listings": [Column("review_status", String(), nullable=False, server_default="approved")],
    }
    for table, columns in legacy_columns.items():
        if table not in inspector.get_table_names():
            continue
        existing = {column["name"] for column in inspect(connection).get_columns(table)}
        for column in columns:
            if column.name not in existing:
                op.add_column(table, column)
    indexes = {index["name"] for index in inspect(connection).get_indexes("internship_listings")}
    if "ix_internship_listings_review_status" not in indexes:
        op.create_index("ix_internship_listings_review_status", "internship_listings", ["review_status"])


def downgrade():
    raise RuntimeError("Restore a database backup to roll back the initial migration")
