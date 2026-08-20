import { type DailyStats } from "wasp/entities";
import { type CalculateDailyStatsJob } from "wasp/server/jobs";
import {
  getDailyPageViews,
  getSources,
} from "./providers/plausibleAnalyticsUtils";
// import { getDailyPageViews, getSources } from './providers/googleAnalyticsUtils';
import { env } from "wasp/server";
import { paymentProcessor } from "../payment/paymentProcessor";
import { SubscriptionStatus } from "../payment/plans";

// RAILWAY: analytics and payments are optional on a fresh template deploy. Upstream lets a
// failure in either abort the whole job, which leaves the admin dashboard with no DailyStats
// row at all — including the user counts, which need no third-party service. These helpers
// degrade a missing/failing provider to zero so the dashboard still reports what it knows.
const isPlausibleConfigured = () =>
  Boolean(env.PLAUSIBLE_API_KEY && env.PLAUSIBLE_SITE_ID);

async function getDailyPageViewsOrZero() {
  if (!isPlausibleConfigured()) {
    return { totalViews: 0, prevDayViewsChangePercent: "0" };
  }
  try {
    return await getDailyPageViews();
  } catch (error) {
    console.error("Skipping page views, analytics provider failed: ", error);
    return { totalViews: 0, prevDayViewsChangePercent: "0" };
  }
}

type PageViewSources = Awaited<ReturnType<typeof getSources>>;

async function getSourcesOrEmpty(): Promise<PageViewSources> {
  if (!isPlausibleConfigured()) {
    return [] as unknown as PageViewSources;
  }
  try {
    return await getSources();
  } catch (error) {
    console.error(
      "Skipping page view sources, analytics provider failed: ",
      error,
    );
    return [] as unknown as PageViewSources;
  }
}

async function fetchTotalRevenueOrZero() {
  try {
    return await paymentProcessor.fetchTotalRevenue();
  } catch (error) {
    console.error("Skipping revenue, payment processor failed: ", error);
    return 0;
  }
}

export type DailyStatsProps = {
  dailyStats?: DailyStats;
  weeklyStats?: DailyStats[];
  isLoading?: boolean;
};

export const calculateDailyStatsJob: CalculateDailyStatsJob<
  never,
  void
> = async (_args, context) => {
  const nowUTC = new Date(Date.now());
  nowUTC.setUTCHours(0, 0, 0, 0);

  const yesterdayUTC = new Date(nowUTC);
  yesterdayUTC.setUTCDate(yesterdayUTC.getUTCDate() - 1);

  try {
    const yesterdaysStats = await context.entities.DailyStats.findFirst({
      where: {
        date: {
          equals: yesterdayUTC,
        },
      },
    });

    const userCount = await context.entities.User.count({});
    // users can have paid but canceled subscriptions which terminate at the end of the period
    // we don't want to count those users as current paying users
    const paidUserCount = await context.entities.User.count({
      where: {
        subscriptionStatus: SubscriptionStatus.Active,
      },
    });

    let userDelta = userCount;
    let paidUserDelta = paidUserCount;
    if (yesterdaysStats) {
      userDelta -= yesterdaysStats.userCount;
      paidUserDelta -= yesterdaysStats.paidUserCount;
    }

    const totalRevenue = await fetchTotalRevenueOrZero();

    const { totalViews, prevDayViewsChangePercent } =
      await getDailyPageViewsOrZero();

    let dailyStats = await context.entities.DailyStats.findUnique({
      where: {
        date: nowUTC,
      },
    });

    if (!dailyStats) {
      console.log("No daily stat found for today, creating one...");
      dailyStats = await context.entities.DailyStats.create({
        data: {
          date: nowUTC,
          totalViews,
          prevDayViewsChangePercent,
          userCount,
          paidUserCount,
          userDelta,
          paidUserDelta,
          totalRevenue,
        },
      });
    } else {
      console.log("Daily stat found for today, updating it...");
      dailyStats = await context.entities.DailyStats.update({
        where: {
          id: dailyStats.id,
        },
        data: {
          totalViews,
          prevDayViewsChangePercent,
          userCount,
          paidUserCount,
          userDelta,
          paidUserDelta,
          totalRevenue,
        },
      });
    }
    const sources = await getSourcesOrEmpty();

    for (const source of sources) {
      let visitors = source.visitors;
      if (typeof source.visitors !== "number") {
        visitors = parseInt(source.visitors);
      }
      await context.entities.PageViewSource.upsert({
        where: {
          date_name: {
            date: nowUTC,
            name: source.source,
          },
        },
        create: {
          date: nowUTC,
          name: source.source,
          visitors,
          dailyStatsId: dailyStats.id,
        },
        update: {
          visitors,
        },
      });
    }

    console.table({ dailyStats });
  } catch (error) {
    console.error("Error calculating daily stats: ", error);
    await context.entities.Logs.create({
      data: {
        message: `Error calculating daily stats: ${error instanceof Error ? error.message : String(error)}`,
        level: "job-error",
      },
    });
  }
};
