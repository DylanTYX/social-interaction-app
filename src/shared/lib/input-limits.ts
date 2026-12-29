/** Length limits for user text, most of which is sent to a model. */

/** One interview answer: about twelve minutes of speech. */
export const MAX_USER_MESSAGE_CHARS = 10_000;

export const MAX_COACH_QUESTION_CHARS = 4_000;

export const MAX_COACH_ANSWER_CHARS = 10_000;

export const MAX_SCENARIO_TITLE_CHARS = 200;

/** Scenario description and round focus. */
export const MAX_SCENARIO_DESCRIPTION_CHARS = 4_000;

/** The rolling conversation summary. */
export const MAX_SUMMARY_CHARS = 4_000;

export const MIN_RESUME_CHARS = 80;
export const MAX_RESUME_CHARS = 24_000;

export const MAX_JOB_DESCRIPTION_CHARS = 30_000;

/** The least a pasted posting can be and still be a posting. */
export const MIN_JOB_DESCRIPTION_CHARS = 80;

/** Any single text field: name, industry, seniority or one trait. */
export const MAX_PERSONA_FIELD_CHARS = 200;

/** Traits, boundaries or interest areas. */
export const MAX_PERSONA_LIST_ITEMS = 12;

export const MAX_SESSION_TITLE_CHARS = 120;

export const MAX_SESSION_NOTES_CHARS = 4_000;

/** Per session. */
export const MAX_SESSION_TAGS = 12;

export const MAX_SESSION_TAG_CHARS = 32;

/** Per bulk action. */
export const MAX_BULK_SESSIONS = 100;
