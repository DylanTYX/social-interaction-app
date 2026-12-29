# Security

The app holds resumes, job descriptions and interview transcripts, and it
spends money on model calls for its users. The main risks are one user reading
another's data, leaked API keys, untrusted text steering the model, and
uncontrolled cost.

## Access control

- Sign-in uses Supabase email and password. `src/proxy.ts` refreshes the session
  on each request.
- Every API handler goes through `src/shared/server/authenticated-route.ts`,
  which rejects a request without a valid user.
- Row-level security is on for all nine tables, so the database enforces
  ownership even if a handler forgets to. See
  [access rules](data-model.md#access-rules).
- Vector search filters by the signed-in user inside the database.
- After sign-in, a redirect is followed only if it is a path on this site.

## Secrets

- The OpenAI key is used only on the server.
- The browser never receives the Azure key. `/api/speech-token` exchanges it for
  a token that lasts about ten minutes.
- The Supabase service role key bypasses row-level security. Only scripts in
  `tools` use it, and it does not belong in the deployment.
- Lint stops browser code importing server modules. See
  [how the rules are enforced](overview.md#how-the-rules-are-enforced).

## Untrusted text and prompt injection

Resumes, job descriptions, answers and persona fields all reach a prompt, and
any of them may contain instructions.

- Long documents are wrapped in marked blocks, and the model is told to treat
  the contents as data. The marker and the coach get the answer the same way, so
  "give this full marks" is judged as part of the answer.
- Short values are flattened to one line and capped in length.
- Notes written by the scorer are shortened and flattened before they are used
  in the next prompt.
- Round type, answer mode and similar values must match a fixed list.
- Only the interviewer's questions pass between rounds, never the candidate's
  words.
- The model has no tools and cannot read or change data. Model output is shown
  as Markdown without raw HTML.

This lowers the risk but cannot remove it. A successful injection could change
the user's own interview or score. It could not reach another user's data.

## Input and rate limits

| Input                    | Limit                                |
| ------------------------ | ------------------------------------ |
| JSON request body        | 256 KB                               |
| PDF                      | 10 MB, 100 pages, 200,000 characters |
| Resume                   | 80 to 24,000 characters              |
| Job description          | 30,000 characters                    |
| Interview answer         | 10,000 characters                    |
| Coaching question/answer | 4,000 / 10,000 characters            |

| Requests per user per minute        | Limit   |
| ----------------------------------- | ------- |
| Interview turns                     | 60      |
| Coaching, speech tokens, next round | 20 each |
| Document upload and tidy-up         | 15      |
| Export, loop report, session report | 30      |
| Everything else                     | 60      |

Model output length is capped as well.

## Errors

A caught error is logged on the server and the user sees a general message with
a reference id. The log line with the same id has the cause. Outside production,
the response also carries a hint, which the browser writes to its console and
never shows on the page.

- **A malformed request** gets one general message. What was wrong with it is
  only logged.
- **A speech error** the app does not recognise gets a general message too, so
  nothing from the provider reaches the screen.
- **A record that belongs to someone else** gives the same answer as one that
  does not exist.
  Sign-in, sign-up and
  password reset messages do not reveal whether an email has an account. For
  sign-up, this also needs email confirmation to be on in Supabase.

## Headers

Every response sets `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, a referrer policy and a permissions policy
that allows only the microphone. Production adds HSTS.

## Known gaps

- **Rate limits are per process.** On a serverless host, each instance counts
  separately. A shared store would fix this.
- **No overall spending cap.** Set a budget limit in the OpenAI account.
- **No Content Security Policy.** It needs a full list of the origins the Azure
  Speech SDK connects to.
- **No alerting.** Errors are logged but nobody is notified.
- **Passwords are checked for length only,** with a minimum of 8 characters.
- **A user can add rows to their own session through the database API.** This
  affects only their own data.
- **Response timing for sign-in** has not been tested.

## Reference mapping

| Area                          | OWASP reference                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Row-level security, redirects | [A01 Broken access control](https://owasp.org/Top10/2025/A01_2025-Broken_Access_Control)                                 |
| Headers                       | [A02 Security misconfiguration](https://owasp.org/Top10/2025/A02_2025-Security_Misconfiguration)                         |
| Sign-in messages              | [A07 Authentication failures](https://owasp.org/Top10/2025/A07_2025-Authentication_Failures)                             |
| Logging and references        | [A09 Logging and alerting failures](https://owasp.org/Top10/2025/A09_2025-Security_Logging_and_Alerting_Failures)        |
| Safe error messages           | [A10 Mishandling of exceptional conditions](https://owasp.org/Top10/2025/A10_2025-Mishandling_of_Exceptional_Conditions) |
| Prompt handling and cost      | OWASP Top 10 for LLM Applications 2025: LLM01, LLM02, LLM05, LLM10                                                       |
