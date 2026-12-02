# EkoTrack

![EkoTrack](screenshots/ekotrack.png)

## Problem

Environmental teams track commitments across projects, owners, due dates and evidence. Spreadsheets often separate the status from the documents and the history of changes.

## Implemented flow

Create a project → assign a commitment → update its status → attach evidence → review its history.

- Project owners create commitments, assign provisioned users and edit project data.
- Assigned contributors can read their commitments, change status and attach evidence.
- Other users cannot enumerate or retrieve these commitments or their files.
- Lists support project, status and title filters.
- Reminder jobs select incomplete commitments due within three days (including overdue items), with a unique reminder per commitment and due date.
- The dashboard derives progress and overdue indicators from current records.

## API

| Method     | Route                                     | Purpose                                          |
| ---------- | ----------------------------------------- | ------------------------------------------------ |
| GET / POST | /api/v1/ekotrack/projects/                | List visible projects or create an owned project |
| PATCH      | /api/v1/ekotrack/projects/{id}/           | Owner edits                                      |
| GET / POST | /api/v1/ekotrack/commitments/             | List or create commitments                       |
| PATCH      | /api/v1/ekotrack/commitments/{id}/        | Update fields with role checks                   |
| POST       | /api/v1/ekotrack/commitments/{id}/upload/ | Attach evidence up to 5 MB                       |
| GET        | /api/v1/ekotrack/evidence/{id}/download/  | Authorized attachment download                   |

## Decisions

Evidence is never served through a public media route. Downloads return attachments with a generic binary content type. File names are randomized in storage; extensions and sizes are validated. A production rollout should add malware scanning and object storage.

History is appended by server-side operations, not supplied by clients. Reminders are deduplicated after success; SMTP delivery is at-least-once because an email can succeed just before a database rollback.

## Review this project

Run the browser demo, create a commitment, complete it and attach a text file. Then inspect the backend permission tests in [ekotrack/tests.py](../backend/ekotrack/tests.py).

## Future work

Organization memberships, recurring commitments, evidence review/approval, export jobs and Azure Blob Storage.
