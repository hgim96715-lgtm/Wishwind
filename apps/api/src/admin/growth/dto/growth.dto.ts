import { z } from 'zod';

const target = z.string().regex(/^(?:[1-9]\d{0,8})?$/).optional();
const date = z.union([z.iso.date(), z.literal('')]).optional();

export const growthWorkspaceSchema = z.object({
  data: z.object({
    instagramGoal: z.string().max(500),
    youtubeGoal: z.string().max(500),
    siteGoal: z.string().max(500),
    experiment: z.string().max(5000),
    observation: z.string().max(5000),
    mondayPlan: z.string().max(500).optional(),
    wednesdayPlan: z.string().max(500).optional(),
    dailyPlan: z.string().max(500).optional(),
    publishingPlans: z.array(z.object({
      schedule: z.string().trim().min(1).max(100),
      content: z.string().trim().min(1).max(500),
    })).max(30).optional(),
    calendarEvents: z.array(z.object({
      id: z.uuid(),
      date: z.iso.date(),
      title: z.string().trim().min(1).max(200),
    })).max(500).optional(),
    instagramMetric: z.enum(['reelViews', 'followers']).optional(),
    youtubeMetric: z.enum(['subscribers', 'views30']).optional(),
    siteMetric: z.enum(['visitors7', 'views7']).optional(),
    instagramTarget: target,
    youtubeTarget: target,
    siteTarget: target,
    instagramStartedOn: date,
    youtubeStartedOn: date,
    siteStartedOn: date,
  }),
  revision: z.number().int().min(0),
});

export type GrowthWorkspaceInput = z.infer<typeof growthWorkspaceSchema>;
export type GrowthWorkspaceData = GrowthWorkspaceInput['data'];
