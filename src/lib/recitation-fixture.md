# F-035 basic subjective recitation workstation

Run `bun run dev` and open `/fixtures/recitation/`. Choose either original
synthetic study prompt, move between three sentences, choose playback speed
and manually follow the current text. The fixture position and speed are
restored locally, with no automatic speech on reload.

Speech is optional: the browser's standard SpeechSynthesis interface must
actually expose a Chinese-language voice marked localService. Play speaks one
sentence using that explicit local voice; resume/pause/stop apply only to the
component's active utterance. Changing sentence/speed, leaving the page or
route swap stops owned speech. If no suitable local voice exists the visible
manual controls remain available and the voice controls stay disabled.
No cloud voice, credentials, external audio, native-device installation,
private source or historical exam answer is present.

A previously known public original politics study page was opened to check
current reading layout. No dedicated audible recitation control was identified
on that page; an attempted navigation expansion did not resolve its selector.
This original standalone interface does not claim a reproduction of an
unobserved reference player. Headless browser capability/control and fallback
may be verified, but audible sound is not asserted without audio evidence.

Run `node --experimental-strip-types --test tests/recitation-fixture.test.ts`.
The hosted browser smoke checks current real local voice capability (never
substitutes a mock voice), sentence navigation, speed, reload, fallback and a
representative screenshot. Rollback removes the additive synthetic fixture.
