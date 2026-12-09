# Job Application Tracker

A personal tracker for one person's job search. It keeps every application in one place, from first interest to final answer.

## Language

**Next action**:
The one thing the user plans to do next on a job, such as an interview or a follow-up email. It always says what to do, and may also say when.
_Avoid_: Task, reminder, to-do

**Status change**:
A job moving from one status to a different one, at a known moment. Saving a job with its status left the same is not a status change. Every status change is kept, including moves backwards and fixes to a wrong click.
_Avoid_: Status update, transition

**From status / To status**:
The two ends of one status change: the status the job left and the status it moved to. The to status is fixed at the moment of the change, so it is not the job's status now.
_Avoid_: Current status (that means the job's status now), old/new

**Starting status**:
The status a job had when it was added. It begins the job's status history but is not a status change, because the job did not move. For a job added before status history existed, the starting status is the status it had on the day tracking began, and it is marked that way, so nobody mistakes it for the status the job was added with.
_Avoid_: Initial change, creation event

**Status history**:
A job's starting status followed by all its status changes, oldest first.
_Avoid_: Audit log, timeline (the timeline is only how status history is shown)

**Source**:
How the user and a job first came together, such as a job board, a referral, or a recruiter who wrote first. If a recruiter made first contact, the source is the recruiter, whatever site the message came through.
_Avoid_: Origin, channel
