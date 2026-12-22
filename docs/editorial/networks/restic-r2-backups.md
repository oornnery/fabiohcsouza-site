# Backups with Restic and Cloudflare R2

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Backups with Restic and Cloudflare R2 |
| Working title (PT) | Backups com Restic e Cloudflare R2 |
| Slug | `restic-r2-backups` |
| Category | `automation` (Automation) |
| Tags | restic, backup, cloudflare-r2, s3, systemd |
| Series | `homelab-ops`, part 5 |
| Project | `self-hosted` |
| Labs tools | none |
| State | outline |

## Reader and outcome

Someone who needs encrypted offsite backups: after reading, they have a repository on R2, a timer, a retention policy and a tested restore.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What did you lose or nearly lose that made you do this?
- Question: Have you restored from it? What did the restore teach you?
- Question: Which data do you dump separately (databases, SQLite) before Restic?

## Outline

1. Why Restic: encrypted, deduplicated snapshots, one static binary, an S3 backend.
1. R2 as the backend: a bucket, an API token scoped to it, the S3 endpoint of the account, env `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `RESTIC_REPOSITORY`, `RESTIC_PASSWORD_FILE`.
1. First run: `restic init`, `restic backup`, `restic snapshots`.
1. Consistent data: dump PostgreSQL, use the SQLite `.backup` command, stop or snapshot where needed.
1. Retention: `restic forget --keep-daily N --keep-weekly N --prune` and what it frees.
1. Scheduling with a systemd timer and alerting when it fails (link to the monitoring article).: 
1. Verification: `restic check`, `restic check --read-data-subset`, and above all a restore to a scratch directory.

## Material to collect

- A timed backup and restore on a lab VM with R2 or a local test repository; the output of each step.
- The systemd service and timer files with placeholders.
- The size and dedup stats from your real data, only if you are comfortable (round the numbers).

## References to check

- Restic manual: https://restic.readthedocs.io/
- Cloudflare R2: https://developers.cloudflare.com/r2/

## Risks: what not to publish

- Bucket names, account IDs, keys, the repository password and any file listing that reveals private data.
