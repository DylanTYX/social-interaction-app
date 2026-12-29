# Deployment

ConvoTrainer runs on Vercel with a hosted Supabase project. Any host that runs
Next.js would work.

## 1. Prepare Supabase

Use a separate project for production if you can.

1. In the **SQL Editor**, run every file in `supabase/migrations/` in number
   order.
2. Make sure the **Email** provider is on, and keep "Confirm email" on.
3. Copy the project URL and the public key.

## 2. Create the Vercel project

1. Import the GitHub repository. Vercel detects Next.js, and the default build
   settings work.
2. Add the environment variables before the first deployment:

   | Variable                        | Needed    |
   | ------------------------------- | --------- |
   | `NEXT_PUBLIC_SUPABASE_URL`      | Yes       |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes       |
   | `OPENAI_API_KEY`                | Yes       |
   | `AZURE_SPEECH_KEY`              | For voice |
   | `AZURE_SPEECH_REGION`           | For voice |

   Leave out `SUPABASE_SERVICE_ROLE_KEY`. The app does not use it. Optional
   variables are listed in the
   [development guide](development.md#environment-variables).

3. Deploy.

Two things to know about Vercel variables:

- They are set per environment. A branch deployment uses **Preview**, so a key
  added only to **Production** is missing there.
- A change applies only to new deployments. Redeploy after editing one.

## 3. Point Supabase at the site

Under **Authentication → URL Configuration**:

- Set the site URL to the production address.
- Add these redirect URLs, with your own hostname:

  ```text
  https://your-app.vercel.app/**
  https://*.vercel.app/**
  http://localhost:3000/**
  ```

The second line allows preview deployments. The pattern matches any Vercel site,
so replace it with a narrower one if your preview addresses allow it.

## 4. Check the deployment

1. The landing page loads.
2. A new account can register and reach the dashboard.
3. A text interview asks a question, accepts an answer and follows up.
4. Ending it opens a report with a score.
5. If voice is set up, a voice interview hears and speaks.

## Updating

Pushes to `main` deploy to production, and other branches get a preview. If a
release includes a new migration, check the notes at the top of the file and run
it before the code that needs it.

## Cost and limits

- Set a monthly budget in the OpenAI account. The app limits requests per user
  but has no overall spending cap.
- Rate limits are counted per server process. See
  [known gaps](../architecture/security.md#known-gaps).
- Routes that call OpenAI may run for up to 60 seconds.

## Troubleshooting

| Symptom                                     | Likely cause and fix                                                               |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| Sign-in works locally but not when deployed | The deployed address is not in the Supabase redirect URLs                          |
| "Supabase is not configured"                | The public variables are missing for this environment. Add them and redeploy       |
| "The interviewer is unavailable right now"  | The OpenAI key is missing, rejected or out of credit in this environment           |
| An error with a `ref`                       | Search the function logs for the `ref`. The line may include a `hint` with the fix |
| Errors on every page after an update        | A migration has not been run                                                       |
| Sending a message fails                     | `0003_functions.sql` has not been run                                              |
| Voice does not start                        | The Azure key or region is missing or does not match                               |

Hints appear in the logs only. In production the browser shows a general message.
