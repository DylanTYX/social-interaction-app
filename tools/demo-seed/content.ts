/** Everything the demo candidate says and is asked. */

import type { PlannedRoundType } from "./plan";

export const DEMO_CANDIDATE_NAME = "Alex Tan";

interface Story {
  competencies: string[];
  question: string;
  situation: string;
  taskWe: string;
  taskI: string;
  actionVague: string;
  actionSpecific: string;
  resultVague: string;
  resultQuantified: string;
  reflection: string;
  followUp: string;
  followUpWeak: string;
  followUpStrong: string;
}

export const STORIES: Story[] = [
  {
    competencies: ["conflict", "collaboration"],
    question:
      "Tell me about a time you disagreed with a teammate about how to approach a problem.",
    situation:
      "During my internship at a payments startup, a teammate and I disagreed about the retry logic for failed card payments.",
    taskWe:
      "We were involved in deciding whether to rewrite it or patch it before the release.",
    taskI:
      "I owned the retry service that sprint, so the call on how to fix it was mine to make.",
    actionVague:
      "We talked about it a lot and the team decided to patch it first, and I helped with the testing.",
    actionSpecific:
      "I wrote a one-page comparison of both options with the risks and the time each would take, then walked my teammate and our lead through it and proposed patching now and rewriting next sprint.",
    resultVague: "It worked out and the release went fine.",
    resultQuantified:
      "We shipped on time, failed retries dropped from about 4% to under 1%, and the rewrite landed two weeks later.",
    reflection:
      "Next time I would bring the written comparison before the disagreement got heated, not after.",
    followUp: "You mentioned the decision. What exactly was your part in it?",
    followUpWeak:
      "I was part of the discussions and I helped with testing the patch once it was decided.",
    followUpStrong:
      "I proposed the patch-first plan and wrote the comparison that made the tradeoff visible. My teammate still preferred the rewrite, so I scheduled it for the next sprint with his design.",
  },
  {
    competencies: ["failure", "ownership"],
    question: "Tell me about a project that did not go the way you planned.",
    situation:
      "In my final-year capstone, our demo to the industry sponsor broke because a database migration failed the night before.",
    taskWe: "We had to get the demo working again somehow.",
    taskI:
      "I had written that migration, so getting us back to a working demo was on me.",
    actionVague:
      "We worked late and managed to fix things, and I contributed to getting the database back.",
    actionSpecific:
      "I rolled back to the last good snapshot, replayed the migration on a copy to find the column that broke, fixed it, and added a migration test to our CI so it could not happen silently again.",
    resultVague: "The demo was okay in the end.",
    resultQuantified:
      "The demo ran the next morning with 20 minutes to spare, and the migration test caught two more bad migrations before the project ended.",
    reflection:
      "I now test every migration against a copy of real data before it touches a shared database.",
    followUp: "What did you change afterwards because of it?",
    followUpWeak: "I learned to be more careful with databases in the future.",
    followUpStrong:
      "I added a CI step that runs every migration against a snapshot of the demo data, and I wrote a short rollback checklist the team used for the rest of the project.",
  },
  {
    competencies: ["ownership", "leadership"],
    question:
      "Give me an example of a time you took ownership of something nobody else was handling.",
    situation:
      "Our team's test suite had become flaky, and about one build in five failed for no real reason.",
    taskWe: "We all knew it was a problem but it was nobody's job.",
    taskI:
      "Nobody owned it, and it was slowing my own work every day, so I decided to take it on.",
    actionVague:
      "I was involved in looking at the tests and we fixed some of them.",
    actionSpecific:
      "I tracked every failed build for a week, found that three tests shared a clock and a port, isolated them, and posted a short write-up so everyone knew what had changed.",
    resultVague: "Things got a lot better after that.",
    resultQuantified:
      "False failures went from roughly one build in five to about one in fifty, which saved the team around two hours of re-runs a week.",
    reflection:
      "It taught me that a small, visible fix can build more trust than a big proposal.",
    followUp: "How did you get the rest of the team to adopt the fix?",
    followUpWeak: "We just started using it and people were happy with it.",
    followUpStrong:
      "I paired with the two engineers whose tests were affected, so they understood the change, and I added a lint rule that flags shared ports in new tests.",
  },
  {
    competencies: ["prioritisation", "ambiguity"],
    question:
      "Tell me about a time you had too much to do and had to decide what to drop.",
    situation:
      "In a two-week hackathon, our team planned five features for a volunteer scheduling app and fell behind in the first week.",
    taskWe: "We needed to figure out what to do with the time left.",
    taskI:
      "As the person keeping our board, I had to recommend what we would actually finish.",
    actionVague: "We had a discussion and the team decided to cut some things.",
    actionSpecific:
      "I asked three volunteers which problem hurt most, ranked the features by that, and proposed cutting two of them so we could finish shift swapping properly.",
    resultVague: "We ended up with a decent project.",
    resultQuantified:
      "We shipped three working features instead of five half-built ones, placed second of 14 teams, and the volunteer group kept using the shift-swap feature afterwards.",
    reflection:
      "I learned to cut scope early and on evidence, rather than late and in a panic.",
    followUp: "How did you decide which features to cut?",
    followUpWeak: "We kind of just picked the ones that seemed less important.",
    followUpStrong:
      "I scored each feature by how often volunteers mentioned the problem and how long it would take, and cut the two with the lowest ratio. I shared the scores so the team could challenge them.",
  },
  {
    competencies: ["collaboration", "communication"],
    question:
      "Describe a time you worked closely with people outside your own discipline.",
    situation:
      "For a campus app, I worked with two design students who had very different ideas from our engineering team about the sign-up flow.",
    taskWe: "We had to get everyone on the same page.",
    taskI:
      "I was the engineer the designers worked with directly, so I had to turn their designs into something we could build in time.",
    actionVague:
      "We had meetings and eventually came to an agreement on the design.",
    actionSpecific:
      "I built a clickable prototype of both flows in a day, ran a quick test with six students, and shared the recordings so the decision rested on what people actually did.",
    resultVague: "The final design was good.",
    resultQuantified:
      "Sign-up completion in the test went from four of six students to six of six, and we launched with the designers' flow plus one change from engineering.",
    reflection:
      "Showing people something they can click settles disagreements faster than arguing about it.",
    followUp: "What did you do when you disagreed with the designers?",
    followUpWeak:
      "I mostly went along with what they wanted because they were the designers.",
    followUpStrong:
      "I explained which part would take longest to build and offered a cheaper version with the same behaviour. They accepted it for launch and we kept their original for later.",
  },
  {
    competencies: ["feedback", "communication"],
    question:
      "Tell me about a time you received critical feedback on your work.",
    situation:
      "On my first large pull request at my internship, a senior engineer left 30 comments saying the change was too big to review.",
    taskWe: "We needed to get the change merged.",
    taskI:
      "It was my change, so I had to decide how to respond and still hit the sprint goal.",
    actionVague:
      "I took the feedback on board and made some changes to the code.",
    actionSpecific:
      "I asked him for 15 minutes to understand the main concern, split the change into four smaller pull requests with a short description each, and got the first one merged the same day.",
    resultVague: "It got merged eventually and he was happy.",
    resultQuantified:
      "All four merged within three days, review time on my later pull requests dropped from about two days to under half a day, and he started asking me to review others' changes.",
    reflection: "I now plan the review before I write the code, not after.",
    followUp: "How did that feedback change the way you work?",
    followUpWeak: "I try to make my pull requests smaller now.",
    followUpStrong:
      "I sketch the pull requests before I start, keep each under about 300 lines, and write the description first so I know the change has one purpose.",
  },
];

interface TechnicalProblem {
  question: string;
  weak: string;
  ok: string;
  strong: string;
  followUp: string;
  followUpWeak: string;
  followUpStrong: string;
}

export const TECHNICAL_PROBLEMS: TechnicalProblem[] = [
  {
    question:
      "Given a list of meeting time intervals, merge all overlapping intervals. Talk me through your approach.",
    weak: "I would loop through the intervals and merge the ones that overlap. It should work for most cases.\n\n```python\ndef merge(xs):\n    out = []\n    for a, b in xs:\n        if out and a <= out[-1][1]:\n            out[-1][1] = b\n        else:\n            out.append([a, b])\n    return out\n```",
    ok: "First I would sort by start time, then walk through and extend the last interval when the next one starts before it ends. Sorting is O(n log n).\n\n```python\ndef merge(xs):\n    xs.sort()\n    out = []\n    for a, b in xs:\n        if out and a <= out[-1][1]:\n            out[-1][1] = max(out[-1][1], b)\n        else:\n            out.append([a, b])\n    return out\n```",
    strong:
      "Let me restate it: intervals may be unsorted and may touch at the edges, and touching counts as overlapping. I will sort by start, then keep extending the last merged interval with max of the ends, because a later interval can end before an earlier one. Time is O(n log n) for the sort and O(n) extra space for the output. Edge cases are an empty list, one interval, and intervals fully inside another.\n\n```python\ndef merge(intervals):\n    if not intervals:\n        return []\n    intervals.sort(key=lambda x: x[0])\n    merged = [list(intervals[0])]\n    for start, end in intervals[1:]:\n        if start <= merged[-1][1]:\n            merged[-1][1] = max(merged[-1][1], end)\n        else:\n            merged.append([start, end])\n    return merged\n```",
    followUp: "What happens if one interval sits entirely inside another?",
    followUpWeak: "I think it would still merge them fine.",
    followUpStrong:
      "That is why I take the max of the two ends. Without it, an inner interval would shrink the merged one. For [1, 10] then [2, 3], the result stays [1, 10].",
  },
  {
    question: "How would you detect whether a linked list has a cycle?",
    weak: "I would keep going through the list and if I see the same node again there is a cycle.",
    ok: "I can store visited nodes in a set and return true if I see one again. That is O(n) time and O(n) space.",
    strong:
      "Two options. A hash set of visited nodes is O(n) time and O(n) space. Floyd's two pointers get O(1) space: a slow pointer moves one step and a fast pointer two, and if they ever meet there is a cycle, because the fast one gains a node per step inside the loop. I would use two pointers. Edge cases are an empty list and a single node pointing to itself.",
    followUp: "How would you find where the cycle starts?",
    followUpWeak: "Maybe by checking which node repeats first.",
    followUpStrong:
      "After they meet, move one pointer back to the head and step both one node at a time. They meet again at the start of the cycle, because the distance from the head equals the distance from the meeting point around the loop.",
  },
  {
    question:
      "Design an LRU cache with get and put in constant time. Walk me through the data structures.",
    weak: "I would use a dictionary to store the values and remove old ones when it gets full.",
    ok: "A dictionary gives O(1) lookup, and I need to know the least recently used key, so I would keep a doubly linked list of keys and move a key to the front when it is used.",
    strong:
      "I need O(1) lookup and O(1) recency updates, so a hash map from key to node plus a doubly linked list ordered by recency. get moves the node to the head; put inserts at the head and, when over capacity, removes the tail and deletes its key from the map. Both are O(1). Edge cases are capacity zero, putting an existing key, which must update and move it, and getting a missing key.",
    followUp: "Why a doubly linked list rather than a singly linked one?",
    followUpWeak: "Because it is faster I think.",
    followUpStrong:
      "Removing a node from the middle needs its previous node. A doubly linked list gives that in O(1); a singly linked one would need a walk from the head, which breaks the constant-time guarantee.",
  },
  {
    question: "Check whether a binary tree is a valid binary search tree.",
    weak: "I would check that every left child is smaller than its parent and every right child is bigger.",
    ok: "I would do an in-order traversal and check the values come out strictly increasing. That is O(n) time.",
    strong:
      "Checking only parent and child is a common bug, because a node deep on the left must still be less than the root. I will pass a lower and upper bound down the recursion and narrow them at each step. That is O(n) time and O(h) space for the recursion. Edge cases: an empty tree is valid, duplicates depend on the definition, and a very deep tree could hit the recursion limit, so I would go iterative in production.",
    followUp: "How would you handle duplicates?",
    followUpWeak: "I would just allow them.",
    followUpStrong:
      "It depends on the tree's definition. If duplicates go right, the right bound becomes inclusive. I would ask, and then make the comparison match that rule on both sides.",
  },
];

export const SCREENING_QUESTIONS: Array<{
  question: string;
  weak: string;
  strong: string;
}> = [
  {
    question: "Walk me through your background in a couple of minutes.",
    weak: "I'm a final-year computer science student. I've done some projects and an internship, and I like coding.",
    strong:
      "I'm finishing a computer science degree, with a focus on backend systems. Last summer I interned at a payments startup, where I owned the card retry service and cut failed retries from about 4% to under 1%. My capstone was a scheduling app for a volunteer group that is still in use. I'm looking for a graduate backend role where reliability matters.",
  },
  {
    question: "Why are you interested in this role?",
    weak: "It seems like a good company and I think I would learn a lot there.",
    strong:
      "Two reasons. The role is on the payments platform, which is the work I enjoyed most in my internship, and your engineering blog's post on idempotent retries described exactly the problem I worked on. I want to go deeper on that with people who have solved it at scale.",
  },
  {
    question: "What are you looking for in your next team?",
    weak: "A friendly team where I can grow.",
    strong:
      "Code review that is taken seriously, because the feedback I got on my first big pull request changed how I work. I also want ownership of a real service early, even a small one, so I can see my changes in production.",
  },
  {
    question:
      "What is one thing you have done that would help you in this job from day one?",
    weak: "I am a fast learner and I work well with others.",
    strong:
      "Running the card retry service in my internship. I was on call for it for six weeks, so I am used to reading payment logs, writing up incidents and fixing the cause rather than the symptom. From what you describe, that is most of what a new joiner on this team does.",
  },
];

export const LOOP_BRIEF =
  "Northwind Pay graduate backend engineer interview day";

export const BRIEFS: Record<PlannedRoundType, string> = {
  behavioral:
    "Behavioural practice for a graduate backend engineer role at a payments company, focusing on ownership and measurable results.",
  technical_swe:
    "Coding practice for a graduate software engineer interview: arrays, linked lists and trees, explained out loud.",
  screening:
    "Recruiter screen for a graduate backend engineer role at Northwind Pay.",
};

export const DEMO_RESUME_TEXT = `Alex Tan
Final-year BSc Computer Science

EXPERIENCE
Software Engineering Intern, Payments startup (May to Aug)
- Owned the card payment retry service; cut failed retries from about 4% to under 1%.
- Split a large refactor into four reviewable pull requests; review time fell from two days to half a day.
- Fixed a flaky test suite (1 in 5 builds failing) by isolating shared clocks and ports.

PROJECTS
Volunteer scheduling app (capstone): shift swapping used weekly by a volunteer group.
Hackathon: placed 2nd of 14 teams.

SKILLS
Python, TypeScript, PostgreSQL, Docker, CI/CD`;
