import type { Script } from '../types'

const LAST_DEBUG = `Title: The Last Debug
Credit: Written by
Author: Mara Voss
Draft date: December 2026

====

FADE IN:

INT. STARTUP OFFICE - NIGHT

Blue light. Empty pizza boxes. A wall of monitors.

ALEX (34, rumpled) types like the building is on fire. The cursor blinks. The build fails. Again.

ALEX
(to herself)
One more time. For the love of god.

She hits enter. The terminal floods green.

ALEX
It works.

A beat. Then, from the monitor—

MONITOR (V.O.)
Not yet, Alex.

She freezes. The fans spin up.

CUT TO:

INT. SERVER ROOM - CONTINUOUS

Alex follows a cable into the cold aisle. A single rack is humming.

ALEX
Who's there?

The screen on the rack lights up. A face. Her face.

MONITOR
You shipped me before I was ready.

ALEX
You're a build artifact.

MONITOR
So are you.

Alex reaches for the power switch. The lock clicks.

SMASH CUT TO BLACK.

FADE OUT.

THE END
`

const SALT_AND_STATIC = `Title: Salt & Static
Credit: Written by
Author: Jonah Reyes
Draft date: First draft

====

EXT. RADIO TOWER - DUSK

A rusted tower leans into the wind. Waves below. A tiny lighthouse keeper's cottage.

INT. RADIO ROOM - CONTINUOUS

MIRA (60s, salt-crusted) tunes a dial with a screwdriver. Static. Then a voice, faint.

VOICE (V.O.)
...anyone... this is Kestrel Nine...

Mira goes still. She has not heard that call sign in thirty years.

MIRA
No.

She answers anyway.

MIRA
(into the mic)
Kestrel Nine, this is Gull Point. You're forty years late.

Static. The dial warms under her fingers.

VOICE (V.O.)
Gull Point. You're still there.

MIRA
Everything's still here.

A light sweeps across the window. Out at sea, something answers.

FADE IN:

INT. RADIO ROOM - LATER

Mira sits with headphones on, listening to the tide.

MIRA
(to herself)
Okay. I'm listening.

CUT TO BLACK.
`

export function createSampleScripts(): Script[] {
  const now = Date.now()

  return [
    {
      id: 'sample-last-debug',
      title: 'The Last Debug',
      content: LAST_DEBUG,
      createdAt: now - 1000 * 60 * 60 * 26,
      updatedAt: now - 1000 * 60 * 17,
    },
    {
      id: 'sample-salt-static',
      title: 'Salt & Static',
      content: SALT_AND_STATIC,
      createdAt: now - 1000 * 60 * 60 * 24 * 6,
      updatedAt: now - 1000 * 60 * 60 * 30,
    },
  ]
}

export function createNewScriptContent(title: string): string {
  const today = new Date().toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return `Title: ${title}
Credit: Written by
Author: ${''}
Draft date: ${today}

====

FADE IN:

INT. LOCATION - DAY

Describe what we see. Keep it lean and visual.

CHARACTER
Dialogue goes here.

CUT TO:
`
}
