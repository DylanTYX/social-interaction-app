# Evidence

This page lists the research behind the marking, the interviewer, the feedback
and the interface. It also says where there is none.

Each row says how well the source supports the choice:

- **Good:** the source studied this, or something very close to it.
- **Partial:** the source supports the idea, but in another setting.
- **None found:** a design choice, to be tested with users.

A mark of † means only a search summary or a secondary source was read, not the
paper. Check those before quoting them.

## Marking

| Choice                                        | Support | Source                                                                                                                                                                         |
| --------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fixed criteria for each round                 | Good    | Structured interviews had the highest average validity (.42) of the selection methods compared by [Sackett et al.][sackett]                                                    |
| A written description for every level         | Partial | Rating scales are one of the eight main research topics on structured interviews in the review by [Levashina et al.][levashina] Only its abstract was read                     |
| Code averages the marks                       | Good    | Combining ratings by formula predicted job performance over 50% better than combining them by judgement, in the meta-analysis by [Kuncel et al.][kuncel]                       |
| Five levels, not 100                          | Good    | Model judges agreed best with people on a 0 to 5 scale (ICC .853, against .840 for 0 to 100 and .805 for 0 to 10) in [a 2026 comparison][scales]. The gap to 0 to 100 is small |
| Marks between levels from likelihoods         | Good    | [G-Eval][geval] does this, to avoid many tied scores                                                                                                                           |
| Telling the marker to ignore length           | Partial | Model judges prefer longer answers, shown by [length-controlled AlpacaEval][length]. An instruction may not remove this                                                        |
| Situation, actions and result in behavioural  | Good    | Stories made up 23% of answers and raised hiring recommendations in [Bangerter et al.][bangerter] The [MIT][mit] and [Caltech][caltech] career guides teach the same structure |
| Coding criteria, including thinking out loud  | Good    | [Ford et al.][ford] studied 70 evaluations from nine software companies and found interviewers care about communication as well as the solution                                |
| System design and CS fundamentals criteria    | Partial | Interview guides from [Microsoft][microsoft]. No study was found                                                                                                               |
| Screening and HR criteria                     | Partial | General advice on structured interviews. No study of these exact criteria was found                                                                                            |
| Not showing the marker who the interviewer is | Partial | [SHRM][shrm] advises separating judgement from anything unrelated to the answer                                                                                                |

Validity here is about hiring decisions made by people. It does not show that
this app's scores predict anything.

## Interviewer dials

| Dial       | Support    | Source                                                                                                                                                                                                                                                                                                       |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Warmth     | Partial    | The interviewer's behaviour changed how applicants spoke and acted in a lab experiment by [Liden et al.][liden] † Secondary accounts say a cold interviewer hurt candidates with low self-esteem most †. Warmth is also one of the two main dimensions of how people [come across to each other][circumplex] |
| Challenge  | Partial    | The other main dimension, dominance, is the nearest match. Being watched while solving a problem cut performance by more than half in [Behroozi et al.][behroozi], so pressure has a real effect                                                                                                             |
| Follow-ups | Good       | Follow-up questions raised performance ratings beyond the effect of extra time, in recorded video interviews, in [Patel et al.][patel] A voice AI interviewer spent only 4.9% of its turns [probing deeper][probe] when left to itself, which is why code sets the limit                                     |
| Surprises  | None found | Kept because an unexpected question is a common fear. Off for beginners                                                                                                                                                                                                                                      |

| Choice                         | Support    | Reason                                                                                                                                                                                                                 |
| ------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Low, medium and high, not 1-10 | None found | No study compares the two for a control like this. This project's own test found only what 2, 5 and 9 did, and two neighbouring settings of one dial were identical. Three levels can each be described and told apart |
| Pace removed from the dials    | Own test   | Its predicted effect failed in the [persona evaluation][own]                                                                                                                                                           |
| Strictness and pushback merged | Own test   | Both raised how demanding the questions were in the [persona evaluation][own]                                                                                                                                          |
| Nationality has no effect      | Ethical    | See [requirements](../product/requirements.md#ethical-requirements)                                                                                                                                                    |

## Feedback

| Choice                                      | Support    | Source                                                                                                                                                                                                                             |
| ------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One thing to change comes before the number | Good       | [Shute][shute] advises being "cautious about providing overall grades" and giving specific, manageable feedback                                                                                                                    |
| Tips after each answer at Guided only       | Good       | [Shute][shute] recommends immediate feedback for difficult tasks and delayed feedback for simpler ones. Help that suits beginners can hold back experts, reviewed by [Kalyuga][kalyuga] †                                          |
| Nothing interrupts an answer                | Good       | Interrupting someone who is working "has been shown to inhibit learning", in [Shute][shute]                                                                                                                                        |
| A choice of difficulty                      | Partial    | 45% of 20 people wanted control over difficulty or guidance in [a study of AI mock interviews][mock]. The [challenge point framework][challenge] says learning is best when difficulty fits skill, but it is about movement skills |
| Practice with automatic feedback helps      | Partial    | Students coached by [MACH][mach] were rated as improved after a week, and control groups were not (90 MIT undergraduates). This app has not been tested                                                                            |
| Rating yourself before seeing the score     | None found | A prompt to reflect. No source was checked                                                                                                                                                                                         |

## Speaking

These are shown as information and never change a score.

| Choice                                  | Support | Source                                                                                                                                                                                                 |
| --------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Up to 3 fillers in 100 words is normal  | Good    | Ordinary conversation has about 6 disfluencies in 100 words, of which about 2.6 are fillers †, in [Bortfeld et al.][bortfeld]                                                                          |
| More than 6 in 100 is worth working on  | Partial | Hesitant speech lowered ratings of competence and employability in [Parton et al.][parton], and fewer fillers went with better interview ratings in [Naim et al.][naim] The exact limit is a judgement |
| 110 to 185 words a minute is ordinary   | Partial | Speech rates differ by situation, in [Tauroza and Allison][rates]. Their figures were not read in the original †, so the exact limits are a judgement                                                  |
| Pauses count from 2.5 seconds           | Partial | About one second of silence is comfortable in conversation (Jefferson, 1989) †, but waiting three seconds improves answers (Rowe, 1986) †                                                              |
| Silence sends an answer after 6 seconds | Partial | A fixed wait trades speed against cutting people off, in [work on ending spoken requests][endpoint] †. The number itself is a judgement, set longer than both figures above                            |
| The same wait at every level            | Good    | Inconsistency makes people "learn something new" and adds mental effort, in the [ten usability heuristics][heuristics] † (Nielsen Norman Group)                                                        |
| "We" is not marked down                 | Good    | "We" went with better ratings than "I" in [Naim et al.][naim] The app only asks what the candidate's own part was                                                                                      |

## Interface

| Choice                                    | Support | Source                                                                                                                                                               |
| ----------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Three questions, with the rest folded     | Good    | [Progressive disclosure][disclosure] shows the few important options first and the rest on request (Nielsen Norman Group)                                            |
| Levels that fill in the other choices     | Partial | Same source, and the choice-of-difficulty row above                                                                                                                  |
| Glass only on bars that float over a page | Good    | [Glassmorphism][glass] "is best when utilized sparingly", its main problem is readable text, and people should be able to reduce transparency (Nielsen Norman Group) |
| An outline of the page while it loads     | Good    | [Skeleton screens][skeleton] suit whole pages that load in under 10 seconds (Nielsen Norman Group)                                                                   |
| A spinner in a button                     | Partial | The same article keeps spinners for one part of a page, with waits of 2 to 10 seconds. Many of these are shorter                                                     |
| Errors in plain words, with a next step   | Good    | [Error messages][errors] should avoid jargon, hide codes unless they help with diagnosis, and offer a remedy (Nielsen Norman Group)                                  |

## What is still missing

- No study has been run with users of this app.
- The new marking and the new dials have not been measured with live models. See
  [paid runs still to do](../evaluation/overview.md#paid-runs-still-to-do).
- Expected marks in the scoring evaluation come from one person.

[endpoint]: https://arxiv.org/abs/2210.14252
[heuristics]: https://www.nngroup.com/articles/ten-usability-heuristics/
[sackett]: https://www.cambridge.org/core/product/A20984B138319E3D432E643978BF026D/core-reader
[levashina]: https://digitalcommons.usu.edu/manage_facpub/423/
[kuncel]: https://doi.org/10.1037/a0034156
[scales]: https://arxiv.org/abs/2601.03444
[geval]: https://arxiv.org/abs/2303.16634
[length]: https://arxiv.org/abs/2404.04475
[bangerter]: https://libra.unine.ch/handle/123456789/4309
[mit]: https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/
[caltech]: https://hr.caltech.edu/departments/recruiting-services/behavioral-interview-guide
[ford]: https://www.microsoft.com/en-us/research/?p=618528
[microsoft]: https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing
[shrm]: https://www.shrm.org/topics-tools/news/talent-acquisition/7-practical-ways-to-reduce-bias-hiring-process
[liden]: https://journals.aom.org/doi/10.5465/256527
[circumplex]: https://pmc.ncbi.nlm.nih.gov/articles/PMC6816327
[behroozi]: https://par.nsf.gov/biblio/10196170
[patel]: https://onlinelibrary.wiley.com/doi/10.1111/ijsa.12514
[probe]: https://arxiv.org/abs/2608.10412
[own]: ../evaluation/overview.md#interviewer-dials
[shute]: https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf
[kalyuga]: https://link.springer.com/article/10.1007%2Fs10648-007-9054-3
[mock]: https://arxiv.org/abs/2506.16542
[challenge]: https://doi.org/10.3200/JMBR.36.2.212-224
[rates]: https://doi.org/10.1093/applin/11.1.90
[mach]: https://dspace.mit.edu/handle/1721.1/92442
[bortfeld]: https://heatherbortfeld.com/wp-content/uploads/2016/09/bortfeld_etal_ls2001.pdf
[parton]: https://aquila.usm.edu/fac_pubs/3581
[naim]: https://arxiv.org/abs/1504.03425
[glass]: https://www.nngroup.com/articles/glassmorphism/
[skeleton]: https://www.nngroup.com/articles/skeleton-screens/
[errors]: https://www.nngroup.com/articles/error-message-guidelines/
[disclosure]: https://nngroup.com/articles/progressive-disclosure/
