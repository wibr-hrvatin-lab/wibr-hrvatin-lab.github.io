import { defineCollection, z } from 'astro:content';

const team = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(),
    role: z.string(),
    email: z.string().optional(),
    photo: z.string().optional(),
    photoPosition: z.string().default('50% 50%'),
    photoZoom: z.number().default(1),
    photo2: z.string().optional(),
    photo2Position: z.string().default('50% 50%'),
    photo2Zoom: z.number().default(1),
    status: z.enum(['current', 'alumni']),
    tier: z.enum(['leadership', 'postdoc', 'grad-student', 'research-tech', 'urop']).optional(),
    order: z.number().default(100),
    alumniYear: z.number().optional(),
    // Fun fact for a torpor lab: the temperature this person sets their own
    // thermostat to at night, in degrees F. Optional — anyone without one is
    // simply left off the thermogram on the team page.
    sleepTemp: z.number().optional(),
    // Overrides the "sleeps at N F" caption for anyone whose number needs a
    // different sentence -- the PI's is the temperature he grew up sleeping at,
    // not his current thermostat. The temperature still has to be in sleepTemp,
    // because that is what positions the face on the axis.
    sleepNote: z.string().optional(),
    // Which photo the thermogram face uses. It defaults to the candid photo2,
    // as the beeswarm has always done, so this only needs setting for someone
    // whose headshot is the better one at 46px.
    sleepFace: z.enum(['photo', 'photo2']).optional(),
  }),
});

// A news image is normally just a path string. Once repositioned via the
// dev-only photo editor (see src/components/DevPhotoEditor.astro), it becomes
// an object carrying the crop alongside the path — this preprocess keeps
// older posts with plain string entries working unchanged.
const newsImage = z.preprocess(
  (val) => (typeof val === 'string' ? { src: val } : val),
  z.object({
    src: z.string(),
    position: z.string().default('50% 50%'),
    zoom: z.number().default(1),
  })
);

const news = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    date: z.date(),
    images: z.array(newsImage).default([]),
    // Where a press mention points. Optional -- most posts are lab news with
    // nowhere to go. When set, the tile shows a "Click to read more" link.
    link: z.string().url().optional(),
    // For coverage of a specific paper: a second link, shown with its citation.
    paper: z
      .object({
        link: z.string().url(),
        citation: z.string(),
      })
      .optional(),
  }),
});

const social = defineCollection({
  type: 'content',
  schema: z.object({
    image: z.string(),
    caption: z.string().optional(),
    // crop of the carousel's 3:2 frame, written by the dev photo editor
    position: z.string().default('50% 50%'),
    zoom: z.number().default(1),
    // When the photo was taken. The carousel runs newest first. Optional so an
    // undated photo still shows rather than failing the build -- it sorts after
    // everything dated, and `order` breaks ties among the undated. Never
    // displayed; it is purely a sort key.
    date: z.date().optional(),
    order: z.number().default(100),
  }),
});

const publications = defineCollection({
  type: 'content',
  schema: z.object({
    citationAuthors: z.string(),
    title: z.string(),
    journal: z.string(),
    year: z.number(),
    doi: z.string(),
    link: z.string().url(),
    order: z.number().default(100),
  }),
});

export const collections = { team, news, social, publications };
