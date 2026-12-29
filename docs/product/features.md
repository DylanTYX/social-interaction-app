# Features

You describe a role, choose the rounds you want, and practise with an AI
interviewer that reacts to your answers. Afterwards you get a report and
coaching.

## Setting up an interview

Setup has four steps. Only a short description of the role is required. Voice is
the default, and text is one choice away.

### 1. Brief

Describe the role in at least 20 characters, or start from an example. You can
also attach:

- **A job description**, pasted or uploaded as a PDF. Questions draw on its
  actual responsibilities. "Tidy this up" removes page clutter from a pasted
  posting and can be undone.
- **A resume**, pasted or uploaded as a PDF. The interviewer reads the whole
  text and asks about it.

Both are saved to your library for next time.

### 2. Rounds

Start from a preset, let the app suggest rounds from the job description, or
build your own. Each round has a type, a length from 5 to 90 minutes and an
optional focus.

| Round           | Opens with                       |
| --------------- | -------------------------------- |
| Screening       | What drew you to the role        |
| Behavioural     | How you got to where you are     |
| HR              | What you want next               |
| Technical SWE   | A coding problem, with an editor |
| System design   | A system and its scale           |
| CS fundamentals | A concept to explain             |

What each round is scored on is in
[round types](../architecture/interviewer.md#round-types).

Two or more rounds make a loop. Each round can have a different interviewer.
Later interviewers know how earlier rounds went, skip the background questions,
and avoid problems you have already been given.

### 3. Interviewer

Choose one of six presets or a persona you have saved, and adjust it if you
like. A persona has a background, a questioning style and six dials: strictness,
warmth, pace, pushback, probing depth and unpredictability. The dials change
what you are asked. They never change how an answer is scored.

### 4. Ready

Check the summary, choose whether to stream replies and show live coaching, and
start. For a voice interview the app checks the microphone first and offers a
text interview if it fails.

## During the interview

- **Questions follow your answers.** Vague answers get a request for specifics.
  Strong ones get a harder question.
- **Voice mode** transcribes as you speak. Four seconds of silence sends the
  answer. The question is spoken and not shown, with a button to show the
  transcript.
- **Text mode** has a typed answer box and a five-minute limit an answer.
- **Coding rounds** show the problem on screen and add an editor for Python,
  JavaScript, TypeScript, Java and SQL. You get 20 minutes for a code answer and
  can switch between speaking and typing code.
- **Live coaching** on wide screens shows confidence, relevance and conciseness,
  plus answer length or speaking pace.
- **You can stop and return.** Progress is saved every turn, so you can resume
  later or end early and still get a report.

The interviewer stays in role. It does not grade you out loud or explain how to
answer.

## Report

- An overall score, with communication and rubric breakdowns
- A radar chart of the sub-scores
- The transcript, with a score, strengths and gaps for every answer
- How the interviewer behaved, and how demanding they were
- Which of 12 competencies the interview explored
- A place for your own notes, and a PDF through the print dialog

The first time you open a report, it asks you to predict your score before
showing it.

A loop also has a combined report, with scores by round and strengths and gaps
that recurred.

## Coaching

For any answer, the coach gives two to four tips, your answer rewritten, and a
suggested answer.

- The advice follows the rubric for that round, so a system design answer is not
  coached as a behavioural story.
- The rewrite is told to use only facts from your answer. It does not always
  comply, so check it before you use it. See
  [coaching results](../evaluation/overview.md#coaching).
- The suggested answer is an example and may contain invented details.
- Coaching in a report is saved, so opening it again costs nothing.

## Quick drills

Drills are single questions without an interview. You answer by speaking or
typing and get coaching, not a score. Spoken answers also show pace, filler
words and pauses.

There are 15 topics with about 20 questions each:

| Group           | Topics                                                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Behavioural     | Behavioural, recruiter screen, HR and people                                                                                                                            |
| Core technical  | Data structures and algorithms, programming and languages, testing and debugging, OOP, databases and SQL, operating systems, computer networks, security, system design |
| Specialisations | AI and machine learning, cloud and DevOps, web and front end                                                                                                            |

A topic is included only if a rubric can describe a good answer to it and a
Computer Science student is likely to be interviewed on it. The candidates came
from [CS2023](https://csed.acm.org/) and the interview guidance published by
[Amazon](https://www.amazon.jobs/content/en/how-we-hire/interview-prep/software-development-topics)
and
[Microsoft](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html).

Drills have no code editor. The questions ask you to talk through an approach,
and code without explanation is one of the things the rubric marks down.

## Progress and history

- **Dashboard** shows recent sessions, a weekly goal and what to practise next.
- **Analytics** tracks scores by round type, because each has its own rubric. It
  also shows weak rubric parts, common gaps, voice delivery and competencies you
  have not been asked about. A chart appears after four scored sessions of a
  type, and a claim about improvement after eight.
- **Sessions** can be searched, filtered, renamed, tagged, pinned, archived,
  deleted and compared two at a time.

## Libraries and settings

- **Libraries** hold personas, job descriptions and resumes. The text of a
  document cannot be changed while an open interview is using it.
- **Tips and guides** explains how answers are judged, using the same rules the
  code applies.
- **Settings** has your profile, password, token usage and estimated cost, a
  JSON export, and deletion of all sessions. The export does not include
  resumes.

## Limits

- **English only.** Interviewers have accents but always speak English.
- **Code is not run.** It is reviewed by reading.
- **No hiring verdict.** You get scores and feedback, not a yes or no.
- **Scores from different interviewers are not directly comparable.** A strict
  interviewer asks harder questions.
- **The effect of practice has not been measured.** No user study has been run.
- **Designed for a laptop.** Interviews open on a phone, but live coaching is
  hidden there.
- **Voice needs a secure page.** Browsers allow the microphone only on HTTPS or
  `localhost`.
- **Accents depend on available voices.** Some nationalities use neutral
  English.
