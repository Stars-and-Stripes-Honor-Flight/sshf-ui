export const WINGMAN_DISCLAIMER = "Wingman can't edit records, and results may not be exact.";

export const WINGMAN_WELCOME = 'Who are you looking for? Put every detail in one question.';

export const WINGMAN_PLACEHOLDER = 'Describe the veterans or guardians to find';

export const WINGMAN_EMPTY_VISIBLE =
  'No matching records. Try rewording with every detail in one question.';

export const WINGMAN_EMPTY_ANNOUNCER = 'No matching records';

export const WINGMAN_CLEAR_CONVERSATION = 'Clear conversation';

export const WINGMAN_CHIP_SECTION = 'Try another search';

export const WINGMAN_EXAMPLES = [
  'Active Vietnam veterans with no flight assigned who are Marines from Milwaukee County',
  'Army veterans who flew in 2026 and had an activity of artillery',
  "Active veterans assigned to a flight who haven't received their apparel",
  'Active Navy veterans from Waukesha County with no flight assigned',
];

export const WINGMAN_INTRO_TITLE = "Hi, I'm Wingman, your Honor Flight AI assistant.";

export const WINGMAN_INTRO_BODY =
  'I can help find veterans and guardians by details like status, branch, era, county, or flight. Put every detail in one question.';

export const WINGMAN_WELCOME_EXAMPLES = WINGMAN_EXAMPLES.slice(0, 2);

export function wingmanChipsAfterQuestion(question) {
  return WINGMAN_EXAMPLES.filter((example) => example !== question).slice(0, 2);
}

export const WINGMAN_INTRO_DISMISS = 'Got it';

export const WINGMAN_INTRO_STORAGE_KEY = 'sshf-wingman-intro-dismissed';