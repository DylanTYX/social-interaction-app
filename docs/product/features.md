# Features

You name a role, choose the type of interview, and practise with an AI
interviewer that reacts to your answers. Afterwards you get a report and
coaching.

## Setting up an interview

Setup is one page with three questions. A panel beside them shows what the
choices add up to, and holds everything that is optional.

**What role is it for?** A few words are enough. You can also add:

- **A job description**, pasted or uploaded as a PDF. Questions draw on its actual
  responsibilities. "Tidy this up" removes page clutter from a pasted posting and
  can be undone.
- **A resume**, pasted or uploaded as a PDF. The interviewer reads the whole text
  and asks about it.

Both are saved to your library for next time.

**Which kind of interview?** Each type has its own criteria, opening and
questions.

| Type            | What it is about                 |
| --------------- | -------------------------------- |
| Screening call  | Your background and motivation   |
| Behavioural     | Stories from your past work      |
| HR              | Motivation, teamwork, logistics  |
| Coding          | Solving a problem in an editor   |
| System design   | Sketching out a large system     |
| CS fundamentals | Short questions on core concepts |

What each is marked on is in
[Marking an answer](../architecture/interviewer.md#marking-an-answer).

**How hard should it be?** The level fills in the rest.

| Level     | For               | Interviewer           | Questions | Tip after each answer |
| --------- | ----------------- | --------------------- | --------- | --------------------- |
| Guided    | New to interviews | Friendly, accepting   | 4         | Yes                   |
| Realistic | Interviewing soon | Even, asks for proof  | 6         | No                    |
| Tough     | Want to be pushed | Reserved, argues back | 8         | No                    |

If you change something a level filled in, its card says so ("Guided, adjusted")
and you can reset it. Choosing a level replaces those changes, and "Restore my
changes" brings them back.

### Changing the details

In the panel you can choose to speak or type, and change the interviewer and the
number of questions. "More options" holds the tips and, for a voice interview,
the spoken questions and the accents.

**Interviewers.** Choose one of six or one you have saved, and set four dials to
low, medium or high: warmth, challenge, follow-ups and surprises. A sample
question shows how the tone changes. Changes here apply to this interview only.
The dials change what you are asked, never how it is marked.

**A full day.** "Practise a full day of rounds" adds more rounds, chosen to suit
the role. Each can have its own interviewer. Later interviewers know how earlier
rounds went, skip the background questions, and avoid problems you have already
been given.

For a voice interview the app checks the microphone first, and offers typing if it
fails.

## During the interview

- **Questions follow your answers.** A vague answer gets a request for the missing
  part. A strong one gets a harder question or a new topic.
- **You can see how far along you are.** The interview ends by itself after the
  last question.
- **Speaking.** The app transcribes as you talk. Press "I'm done", or stop for six
  seconds. This is the same at every level, and an answer can last three minutes.
  The question is spoken and shown, and you can hide the words.
- **Typing.** A box with a five-minute limit for each answer.
- **Coding.** The problem stays beside an editor for Python, JavaScript,
  TypeScript, Java and SQL. A code answer has 20 minutes, and you can switch
  between talking and writing code.
- **Tips.** If they are on, each answer is followed by one thing that worked and
  one to do next.
- **Silence gets a second chance.** The question is asked again once, then the
  interview moves on.
- **You can stop.** "Finish early" gives you a report on what you have answered, or
  keeps your place so that you can carry on later.

The interviewer stays in role. It does not say how you did or explain how to
answer. When it is over, you rate yourself from 1 to 5 before you see the report.

## Report

In this order:

1. The one thing to change next time, with your score out of 5 beside how you
   rated yourself
2. What the score is made of, with each criterion from 1 to 5
3. For spoken interviews, your pace, filler words and pauses, which do not affect
   the score
4. Every answer, which opens to show what worked, what was missing and coaching
5. A place for your own notes

You can download it as a PDF. An answer of only a word or two is not marked and
does not count.

"Practise with one question" opens a drill on the part that was marked lowest.

A full day also has a combined report. It starts with the one thing to work on,
then gives a score for each round and the strengths and gaps that came up more
than once. The scores are not averaged, because each type is marked differently.

## Coaching

For any answer, the coach gives two to four tips, your answer rewritten, and a
suggested answer.

- The advice follows the criteria for that type, so a system design answer is not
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

A drill opened from a report says which part it is working on, such as "Result",
and the first tip is about that part.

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

- **Home** shows the one thing to do next, your weekly goal, recent interviews and
  the trend for the type you practise most.
- **Progress** tracks each type on its own, because each has its own criteria. It
  shows your scores over time, each criterion, how your speaking has changed, and
  behavioural topics you have not been asked about. A chart appears after four
  scored interviews of a type, and a claim about improvement after eight.
- **Past interviews** can be searched, filtered, renamed, tagged, pinned, archived,
  deleted and compared two at a time. Two different types are compared only on the
  parts they share.

## Library, help and settings

- **Library** holds interviewers, job descriptions and resumes. The text of a
  document cannot be changed while an open interview is using it.
- **Help** explains how answers are marked, using the same descriptions the marker
  is given.
- **Settings** has your profile, password, token usage and estimated cost, a JSON
  export, and deletion of all interviews. The export covers your profile,
  interviews, transcripts, interviewers, job descriptions and resumes.

## Loading and errors

- A page shows its own outline while it loads, and a button says what it is
  doing.
- An error says what happened and what to do next, with a way to try again. Your
  answer is kept when it could not be sent.

## Limits

- **English only.** Interviewers have accents but always speak English.
- **Code is not run.** It is reviewed by reading.
- **No hiring verdict.** You get scores and feedback, not a yes or no.
- **Scores from different interviewers are not directly comparable.** A demanding
  interviewer asks harder questions. Progress says so when they change.
- **The effect of practice has not been measured.** No user study has been run.
- **Coding is easier on a laptop.** Every page works on a phone, but the editor is
  cramped there.
- **Voice needs a secure page.** Browsers allow the microphone only on HTTPS or
  `localhost`.
- **Accents depend on available voices.** Some nationalities use neutral
  English.
