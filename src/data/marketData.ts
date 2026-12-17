import {
  AssetSector,
  PortfolioState,
  PricePoint,
  RiskLevel,
  StockAsset,
  Timeframe,
} from '../types/wealth';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildHistorySeries(
  currentPrice: number,
  seed: number,
  volatility: number,
  annualDrift: number
): Record<Timeframe, PricePoint[]> {
  const rand = seededRandom(seed);

  const generateBackwards = (
    count: number,
    stepVol: number,
    stepDrift: number,
    labelFn: (idx: number, total: number) => string
  ): PricePoint[] => {
    const prices: number[] = new Array(count);
    prices[count - 1] = Number(currentPrice.toFixed(2));
    for (let i = count - 2; i >= 0; i--) {
      const shock = (rand() - 0.5) * 2 * stepVol;
      const prev = prices[i + 1] / (1 + stepDrift + shock);
      prices[i] = Number(Math.max(1, prev).toFixed(2));
    }
    return prices.map((price, idx) => ({
      label: labelFn(idx, count),
      price,
    }));
  };

  const dayTimes = [
    '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM',
    '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM',
  ];

  const weekDays = ['Mon AM', 'Mon PM', 'Tue AM', 'Tue PM', 'Wed AM', 'Wed PM', 'Thu AM', 'Thu PM', 'Fri AM', 'Fri PM'];
  const monthLabels = Array.from({ length: 22 }, (_, i) => `Day ${i + 1}`);
  const yearMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return {
    '1D': generateBackwards(dayTimes.length, volatility * 0.0045, annualDrift / 252 / 14, (i) => dayTimes[i]),
    '1W': generateBackwards(weekDays.length, volatility * 0.011, annualDrift / 52 / 2, (i) => weekDays[i]),
    '1M': generateBackwards(monthLabels.length, volatility * 0.016, annualDrift / 252, (i) => monthLabels[i]),
    '1Y': generateBackwards(yearMonths.length, volatility * 0.042, annualDrift / 12, (i) => yearMonths[i]),
  };
}

interface CompactStockDef {
  ticker: string;
  name: string;
  sector: AssetSector;
  assetClass: 'ETF' | 'Stock';
  price: number;
  dailyChangePct: number;
  peRatio: number | null;
  dividendYield: number;
  beta: number;
  marketCapLabel: string;
  plainSummary: string;
}

const COMPACT_UNIVERSE: CompactStockDef[] = [
  // Broad ETFs (14)
  { ticker: 'VTI', name: 'Vanguard Total Stock Market ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 294.4, dailyChangePct: 0.68, peRatio: 24.8, dividendYield: 1.32, beta: 1.0, marketCapLabel: '$450B Fund', plainSummary: 'Owns small slices of nearly every public US company—over 3,600 businesses in one low-fee fund.' },
  { ticker: 'VOO', name: 'Vanguard S&P 500 ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 548.15, dailyChangePct: 0.74, peRatio: 25.4, dividendYield: 1.24, beta: 1.0, marketCapLabel: '$580B Fund', plainSummary: 'Tracks the 500 largest, most established American companies across tech, healthcare, finance, and retail.' },
  { ticker: 'SPY', name: 'SPDR S&P 500 ETF Trust', sector: 'Broad ETFs', assetClass: 'ETF', price: 596.3, dailyChangePct: 0.71, peRatio: 25.4, dividendYield: 1.21, beta: 1.0, marketCapLabel: '$620B Fund', plainSummary: 'The oldest and most heavily traded S&P 500 index fund, tracking 500 leading US corporations.' },
  { ticker: 'QQQ', name: 'Invesco QQQ Trust (Nasdaq-100)', sector: 'Broad ETFs', assetClass: 'ETF', price: 518.4, dailyChangePct: 1.05, peRatio: 32.1, dividendYield: 0.58, beta: 1.18, marketCapLabel: '$310B Fund', plainSummary: 'Focuses on the 100 largest non-financial companies on Nasdaq, heavily tilted toward big tech.' },
  { ticker: 'SCHD', name: 'Schwab US Dividend Equity ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 84.9, dailyChangePct: 0.42, peRatio: 16.2, dividendYield: 3.55, beta: 0.78, marketCapLabel: '$64B Fund', plainSummary: 'Holds 100 financially healthy companies with strong records of paying steady, growing cash dividends.' },
  { ticker: 'DIA', name: 'SPDR Dow Jones Industrial Average ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 438.2, dailyChangePct: 0.48, peRatio: 22.1, dividendYield: 1.65, beta: 0.91, marketCapLabel: '$38B Fund', plainSummary: 'Tracks the 30 blue-chip American household giants that make up the Dow Jones Industrial Average.' },
  { ticker: 'IWM', name: 'iShares Russell 2000 Small-Cap ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 228.5, dailyChangePct: -0.35, peRatio: 19.4, dividendYield: 1.18, beta: 1.19, marketCapLabel: '$72B Fund', plainSummary: 'Invests in 2,000 smaller US companies with higher domestic growth sensitivity.' },
  { ticker: 'VXUS', name: 'Vanguard Total International Stock ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 63.8, dailyChangePct: 0.29, peRatio: 15.6, dividendYield: 3.05, beta: 0.86, marketCapLabel: '$78B Fund', plainSummary: 'Owns thousands of companies across Europe, Japan, and emerging markets outside the United States.' },
  { ticker: 'BND', name: 'Vanguard Total Bond Market ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 73.1, dailyChangePct: 0.14, peRatio: null, dividendYield: 4.15, beta: 0.22, marketCapLabel: '$120B Fund', plainSummary: 'Holds US government and corporate bonds to deliver steady monthly interest with low stock-like swings.' },
  { ticker: 'GLD', name: 'SPDR Gold Shares ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 244.6, dailyChangePct: 0.52, peRatio: null, dividendYield: 0, beta: 0.15, marketCapLabel: '$74B Fund', plainSummary: 'Tracks the price of physical gold bullion as a traditional store of value during inflation.' },
  { ticker: 'XLK', name: 'Technology Select Sector SPDR Fund', sector: 'Broad ETFs', assetClass: 'ETF', price: 234.9, dailyChangePct: 1.12, peRatio: 33.4, dividendYield: 0.64, beta: 1.24, marketCapLabel: '$71B Fund', plainSummary: 'Bundles major US software, hardware, and semiconductor stocks into a single fund.' },
  { ticker: 'XLF', name: 'Financial Select Sector SPDR Fund', sector: 'Broad ETFs', assetClass: 'ETF', price: 49.4, dailyChangePct: 0.61, peRatio: 15.8, dividendYield: 1.48, beta: 1.04, marketCapLabel: '$49B Fund', plainSummary: 'Owns America’s biggest banks, payment networks, insurers, and asset managers.' },
  { ticker: 'XLV', name: 'Health Care Select Sector SPDR Fund', sector: 'Broad ETFs', assetClass: 'ETF', price: 146.7, dailyChangePct: 0.21, peRatio: 21.5, dividendYield: 1.54, beta: 0.64, marketCapLabel: '$40B Fund', plainSummary: 'Spread across major pharmaceutical makers, health insurers, and medical device companies.' },
  { ticker: 'ARKK', name: 'ARK Innovation ETF', sector: 'Broad ETFs', assetClass: 'ETF', price: 58.2, dailyChangePct: -1.35, peRatio: null, dividendYield: 0, beta: 1.82, marketCapLabel: '$6.8B Fund', plainSummary: 'Concentrated high-risk fund targeting disruptive biotech, robotics, and software companies.' },

  // Technology (25)
  { ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology', assetClass: 'Stock', price: 238.6, dailyChangePct: 1.18, peRatio: 32.4, dividendYield: 0.43, beta: 1.15, marketCapLabel: '$3.6T', plainSummary: 'Designs iPhones, Macs, wearables, and high-margin digital services used by over two billion people.' },
  { ticker: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology', assetClass: 'Stock', price: 446.8, dailyChangePct: 0.95, peRatio: 34.1, dividendYield: 0.72, beta: 0.96, marketCapLabel: '$3.3T', plainSummary: 'Powers enterprise cloud computing (Azure), Office 365 software, and workplace productivity tools.' },
  { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology', assetClass: 'Stock', price: 136.45, dailyChangePct: -1.64, peRatio: 48.2, dividendYield: 0.03, beta: 1.72, marketCapLabel: '$3.3T', plainSummary: 'Designs high-speed computer chips and software powering data centers, graphics, and accelerated computing.' },
  { ticker: 'AVGO', name: 'Broadcom Inc.', sector: 'Technology', assetClass: 'Stock', price: 218.4, dailyChangePct: 1.85, peRatio: 38.6, dividendYield: 1.08, beta: 1.28, marketCapLabel: '$1.0T', plainSummary: 'Builds networking chips, custom silicon for cloud giants, and enterprise infrastructure software.' },
  { ticker: 'ORCL', name: 'Oracle Corporation', sector: 'Technology', assetClass: 'Stock', price: 174.2, dailyChangePct: 0.84, peRatio: 29.7, dividendYield: 0.92, beta: 1.03, marketCapLabel: '$485B', plainSummary: 'Provides core corporate databases and rapidly expanding cloud server infrastructure.' },
  { ticker: 'CRM', name: 'Salesforce Inc.', sector: 'Technology', assetClass: 'Stock', price: 342.5, dailyChangePct: 0.62, peRatio: 41.2, dividendYield: 0.47, beta: 1.21, marketCapLabel: '$328B', plainSummary: 'Operates the leading cloud software platform businesses use to manage sales and customer support.' },
  { ticker: 'ADBE', name: 'Adobe Inc.', sector: 'Technology', assetClass: 'Stock', price: 478.9, dailyChangePct: -0.78, peRatio: 35.4, dividendYield: 0, beta: 1.29, marketCapLabel: '$210B', plainSummary: 'Sells Photoshop, Premiere, and Acrobat PDF tools on recurring creative and document subscriptions.' },
  { ticker: 'AMD', name: 'Advanced Micro Devices', sector: 'Technology', assetClass: 'Stock', price: 134.8, dailyChangePct: -1.15, peRatio: 44.5, dividendYield: 0, beta: 1.66, marketCapLabel: '$218B', plainSummary: 'Designs PC processors, server CPUs, and data-center accelerator chips competing across cloud servers.' },
  { ticker: 'INTC', name: 'Intel Corporation', sector: 'Technology', assetClass: 'Stock', price: 21.4, dailyChangePct: -0.92, peRatio: null, dividendYield: 0, beta: 1.38, marketCapLabel: '$92B', plainSummary: 'Designs and manufactures PC and server processors while investing heavily in US chip factories.' },
  { ticker: 'QCOM', name: 'Qualcomm Inc.', sector: 'Technology', assetClass: 'Stock', price: 162.3, dailyChangePct: 0.75, peRatio: 18.2, dividendYield: 2.09, beta: 1.27, marketCapLabel: '$180B', plainSummary: 'Creates mobile wireless chips and smartphone processors used across Android devices and connected cars.' },
  { ticker: 'TXN', name: 'Texas Instruments', sector: 'Technology', assetClass: 'Stock', price: 196.4, dailyChangePct: 0.31, peRatio: 33.8, dividendYield: 2.76, beta: 1.01, marketCapLabel: '$179B', plainSummary: 'Makes analog chips found inside cars, factory robots, appliances, and industrial sensors.' },
  { ticker: 'CSCO', name: 'Cisco Systems', sector: 'Technology', assetClass: 'Stock', price: 58.9, dailyChangePct: 0.44, peRatio: 19.6, dividendYield: 2.72, beta: 0.85, marketCapLabel: '$234B', plainSummary: 'Builds internet routers, office network switches, and enterprise cybersecurity hardware.' },
  { ticker: 'IBM', name: 'IBM Corporation', sector: 'Technology', assetClass: 'Stock', price: 224.6, dailyChangePct: 0.56, peRatio: 23.8, dividendYield: 2.98, beta: 0.72, marketCapLabel: '$207B', plainSummary: 'Supplies hybrid cloud software, mainframe systems, and IT consulting to large global banks and governments.' },
  { ticker: 'NOW', name: 'ServiceNow Inc.', sector: 'Technology', assetClass: 'Stock', price: 1068.0, dailyChangePct: 1.24, peRatio: 64.5, dividendYield: 0, beta: 1.18, marketCapLabel: '$219B', plainSummary: 'Automates IT helpdesks, HR workflows, and enterprise operations for major corporations.' },
  { ticker: 'INTU', name: 'Intuit Inc.', sector: 'Technology', assetClass: 'Stock', price: 642.1, dailyChangePct: 0.47, peRatio: 43.0, dividendYield: 0.65, beta: 1.14, marketCapLabel: '$179B', plainSummary: 'Maker of TurboTax, QuickBooks, and Credit Karma used by individuals and small businesses.' },
  { ticker: 'AMAT', name: 'Applied Materials', sector: 'Technology', assetClass: 'Stock', price: 174.6, dailyChangePct: -0.68, peRatio: 19.8, dividendYield: 0.92, beta: 1.48, marketCapLabel: '$143B', plainSummary: 'Builds precision machinery that semiconductor factories need to manufacture microchips.' },
  { ticker: 'MU', name: 'Micron Technology', sector: 'Technology', assetClass: 'Stock', price: 104.2, dailyChangePct: -1.42, peRatio: 22.4, dividendYield: 0.44, beta: 1.45, marketCapLabel: '$115B', plainSummary: 'Manufactures high-bandwidth memory and flash storage chips for servers, phones, and laptops.' },
  { ticker: 'PANW', name: 'Palo Alto Networks', sector: 'Technology', assetClass: 'Stock', price: 192.8, dailyChangePct: 0.89, peRatio: 52.1, dividendYield: 0, beta: 1.19, marketCapLabel: '$126B', plainSummary: 'Protects corporate networks and cloud workloads with enterprise firewall and security software.' },
  { ticker: 'CRWD', name: 'CrowdStrike Holdings', sector: 'Technology', assetClass: 'Stock', price: 364.5, dailyChangePct: 1.12, peRatio: 74.0, dividendYield: 0, beta: 1.38, marketCapLabel: '$89B', plainSummary: 'Provides cloud-based endpoint cybersecurity defending company laptops and servers.' },
  { ticker: 'SNOW', name: 'Snowflake Inc.', sector: 'Technology', assetClass: 'Stock', price: 168.4, dailyChangePct: -0.95, peRatio: null, dividendYield: 0, beta: 1.62, marketCapLabel: '$56B', plainSummary: 'Runs a cloud data-warehouse platform where companies store and analyze large datasets.' },
  { ticker: 'PLTR', name: 'Palantir Technologies', sector: 'Technology', assetClass: 'Stock', price: 74.3, dailyChangePct: 2.35, peRatio: 98.0, dividendYield: 0, beta: 1.88, marketCapLabel: '$168B', plainSummary: 'Builds data-integration and operational decision software for government agencies and businesses.' },
  { ticker: 'SHOP', name: 'Shopify Inc.', sector: 'Technology', assetClass: 'Stock', price: 112.4, dailyChangePct: 1.42, peRatio: 66.2, dividendYield: 0, beta: 1.69, marketCapLabel: '$145B', plainSummary: 'Powers online storefronts, checkout payments, and shipping tools for millions of merchants.' },
  { ticker: 'UBER', name: 'Uber Technologies', sector: 'Technology', assetClass: 'Stock', price: 66.8, dailyChangePct: 0.72, peRatio: 28.4, dividendYield: 0, beta: 1.34, marketCapLabel: '$140B', plainSummary: 'Connects riders, drivers, restaurants, and freight carriers across ride-hailing and food delivery.' },
  { ticker: 'TSM', name: 'Taiwan Semiconductor (TSMC)', sector: 'Technology', assetClass: 'Stock', price: 196.7, dailyChangePct: 1.08, peRatio: 27.6, dividendYield: 1.24, beta: 1.26, marketCapLabel: '$1.02T', plainSummary: 'World’s largest contract chip foundry, manufacturing advanced processors for Apple, NVIDIA, and AMD.' },
  { ticker: 'ASML', name: 'ASML Holding', sector: 'Technology', assetClass: 'Stock', price: 718.0, dailyChangePct: -0.54, peRatio: 35.8, dividendYield: 0.91, beta: 1.36, marketCapLabel: '$284B', plainSummary: 'Sole global builder of extreme-ultraviolet lithography machines used to print leading-edge chips.' },

  // Communication (11)
  { ticker: 'GOOGL', name: 'Alphabet Inc. (Google)', sector: 'Communication', assetClass: 'Stock', price: 189.3, dailyChangePct: 0.54, peRatio: 23.8, dividendYield: 0.42, beta: 1.08, marketCapLabel: '$2.3T', plainSummary: 'Operates Google Search, YouTube, Android, and Google Cloud—earning most revenue from digital ads.' },
  { ticker: 'META', name: 'Meta Platforms Inc.', sector: 'Communication', assetClass: 'Stock', price: 618.4, dailyChangePct: 1.28, peRatio: 27.9, dividendYield: 0.32, beta: 1.28, marketCapLabel: '$1.56T', plainSummary: 'Owns Instagram, Facebook, WhatsApp, and Threads, reaching over 3 billion daily users.' },
  { ticker: 'NFLX', name: 'Netflix Inc.', sector: 'Communication', assetClass: 'Stock', price: 918.2, dailyChangePct: 1.45, peRatio: 44.6, dividendYield: 0, beta: 1.29, marketCapLabel: '$392B', plainSummary: 'Global streaming entertainment leader funded by monthly viewer subscriptions and ad-supported tiers.' },
  { ticker: 'DIS', name: 'The Walt Disney Company', sector: 'Communication', assetClass: 'Stock', price: 114.6, dailyChangePct: 0.38, peRatio: 22.8, dividendYield: 0.87, beta: 1.18, marketCapLabel: '$207B', plainSummary: 'Operates Disney theme parks, ESPN sports networks, film studios, and Disney+ streaming.' },
  { ticker: 'TMUS', name: 'T-Mobile US', sector: 'Communication', assetClass: 'Stock', price: 232.4, dailyChangePct: 0.41, peRatio: 24.5, dividendYield: 1.52, beta: 0.58, marketCapLabel: '$268B', plainSummary: 'Major US 5G wireless carrier earning steady monthly phone and home-internet bills.' },
  { ticker: 'VZ', name: 'Verizon Communications', sector: 'Communication', assetClass: 'Stock', price: 42.15, dailyChangePct: -0.18, peRatio: 11.4, dividendYield: 6.42, beta: 0.44, marketCapLabel: '$177B', plainSummary: 'Nationwide mobile and fiber-internet utility known for its high quarterly cash dividend.' },
  { ticker: 'T', name: 'AT&T Inc.', sector: 'Communication', assetClass: 'Stock', price: 22.9, dailyChangePct: 0.22, peRatio: 12.1, dividendYield: 4.85, beta: 0.52, marketCapLabel: '$164B', plainSummary: 'Provides US wireless cellular service and residential fiber broadband connections.' },
  { ticker: 'SPOT', name: 'Spotify Technology', sector: 'Communication', assetClass: 'Stock', price: 468.2, dailyChangePct: 1.65, peRatio: 68.0, dividendYield: 0, beta: 1.48, marketCapLabel: '$94B', plainSummary: 'Leading music, podcast, and audiobook streaming app with paid subscribers and ad revenue.' },
  { ticker: 'EA', name: 'Electronic Arts', sector: 'Communication', assetClass: 'Stock', price: 148.5, dailyChangePct: 0.19, peRatio: 24.2, dividendYield: 0.51, beta: 0.78, marketCapLabel: '$39B', plainSummary: 'Publishes major video game franchises including EA Sports FC, Madden NFL, and Apex Legends.' },
  { ticker: 'TTWO', name: 'Take-Two Interactive', sector: 'Communication', assetClass: 'Stock', price: 184.2, dailyChangePct: 0.64, peRatio: null, dividendYield: 0, beta: 0.94, marketCapLabel: '$32B', plainSummary: 'Video game publisher behind Grand Theft Auto, Red Dead Redemption, and NBA 2K.' },
  { ticker: 'RBLX', name: 'Roblox Corporation', sector: 'Communication', assetClass: 'Stock', price: 58.4, dailyChangePct: -1.12, peRatio: null, dividendYield: 0, beta: 1.68, marketCapLabel: '$38B', plainSummary: 'Online gaming and user-created virtual world platform monetized through virtual currency.' },

  // Consumer (21)
  { ticker: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer', assetClass: 'Stock', price: 226.4, dailyChangePct: 1.04, peRatio: 43.2, dividendYield: 0, beta: 1.19, marketCapLabel: '$2.38T', plainSummary: 'Combines the largest online retail store, Prime memberships, and AWS cloud computing.' },
  { ticker: 'TSLA', name: 'Tesla Inc.', sector: 'Consumer', assetClass: 'Stock', price: 398.5, dailyChangePct: -2.15, peRatio: 88.4, dividendYield: 0, beta: 2.05, marketCapLabel: '$1.28T', plainSummary: 'Builds electric vehicles, battery energy storage packs, and charging networks globally.' },
  { ticker: 'COST', name: 'Costco Wholesale', sector: 'Consumer', assetClass: 'Stock', price: 924.1, dailyChangePct: 0.36, peRatio: 52.0, dividendYield: 0.51, beta: 0.79, marketCapLabel: '$410B', plainSummary: 'Membership-only warehouse retailer selling groceries and goods at thin markups plus renewal fees.' },
  { ticker: 'WMT', name: 'Walmart Inc.', sector: 'Consumer', assetClass: 'Stock', price: 93.4, dailyChangePct: 0.48, peRatio: 36.2, dividendYield: 0.89, beta: 0.54, marketCapLabel: '$752B', plainSummary: 'America’s largest grocer and discount retailer operating supercenters, Sam’s Club, and online delivery.' },
  { ticker: 'HD', name: 'The Home Depot', sector: 'Consumer', assetClass: 'Stock', price: 412.6, dailyChangePct: 0.55, peRatio: 27.4, dividendYield: 2.18, beta: 0.98, marketCapLabel: '$409B', plainSummary: 'Largest home-improvement retailer serving homeowners, remodelers, and construction contractors.' },
  { ticker: 'LOW', name: 'Lowe’s Companies', sector: 'Consumer', assetClass: 'Stock', price: 266.3, dailyChangePct: 0.42, peRatio: 22.1, dividendYield: 1.72, beta: 1.02, marketCapLabel: '$151B', plainSummary: 'Operates home-improvement warehouse stores supplying appliances, lumber, and garden tools.' },
  { ticker: 'TGT', name: 'Target Corporation', sector: 'Consumer', assetClass: 'Stock', price: 136.8, dailyChangePct: -0.45, peRatio: 14.6, dividendYield: 3.28, beta: 1.09, marketCapLabel: '$63B', plainSummary: 'Nationwide general merchandise retailer offering apparel, home goods, and groceries.' },
  { ticker: 'MCD', name: 'McDonald’s Corporation', sector: 'Consumer', assetClass: 'Stock', price: 294.2, dailyChangePct: 0.27, peRatio: 25.3, dividendYield: 2.41, beta: 0.67, marketCapLabel: '$211B', plainSummary: 'Franchises over 40,000 quick-service restaurants globally, earning royalties and real-estate rent.' },
  { ticker: 'SBUX', name: 'Starbucks Corporation', sector: 'Consumer', assetClass: 'Stock', price: 96.4, dailyChangePct: -0.52, peRatio: 28.9, dividendYield: 2.53, beta: 0.94, marketCapLabel: '$109B', plainSummary: 'Global specialty coffeehouse chain with mobile ordering and loyalty card balances.' },
  { ticker: 'NKE', name: 'NIKE Inc.', sector: 'Consumer', assetClass: 'Stock', price: 78.2, dailyChangePct: -0.84, peRatio: 22.6, dividendYield: 2.04, beta: 1.08, marketCapLabel: '$117B', plainSummary: 'Designs athletic footwear, sportswear, and Jordan Brand gear sold worldwide.' },
  { ticker: 'KO', name: 'The Coca-Cola Company', sector: 'Consumer', assetClass: 'Stock', price: 63.4, dailyChangePct: 0.18, peRatio: 24.8, dividendYield: 3.06, beta: 0.56, marketCapLabel: '$273B', plainSummary: 'Owns global beverage brands including Coca-Cola, Sprite, Minute Maid, and Smartwater.' },
  { ticker: 'PEP', name: 'PepsiCo Inc.', sector: 'Consumer', assetClass: 'Stock', price: 158.9, dailyChangePct: 0.12, peRatio: 22.3, dividendYield: 3.41, beta: 0.52, marketCapLabel: '$218B', plainSummary: 'Produces both drinks (Pepsi, Gatorade) and snack staples (Lay’s, Doritos, Quaker).' },
  { ticker: 'PG', name: 'Procter & Gamble', sector: 'Consumer', assetClass: 'Stock', price: 171.25, dailyChangePct: -0.22, peRatio: 26.1, dividendYield: 2.38, beta: 0.46, marketCapLabel: '$402B', plainSummary: 'Manufactures everyday household essentials like Tide, Pampers, and Gillette.' },
  { ticker: 'PM', name: 'Philip Morris International', sector: 'Consumer', assetClass: 'Stock', price: 128.4, dailyChangePct: 0.34, peRatio: 21.8, dividendYield: 4.21, beta: 0.61, marketCapLabel: '$199B', plainSummary: 'International consumer products firm focusing on smoke-free nicotine alternatives and high dividends.' },
  { ticker: 'ABNB', name: 'Airbnb Inc.', sector: 'Consumer', assetClass: 'Stock', price: 136.5, dailyChangePct: 0.91, peRatio: 33.4, dividendYield: 0, beta: 1.32, marketCapLabel: '$86B', plainSummary: 'Connects travelers with short-term home stays and vacation rentals around the world.' },
  { ticker: 'BKNG', name: 'Booking Holdings', sector: 'Consumer', assetClass: 'Stock', price: 5085.0, dailyChangePct: 0.65, peRatio: 31.2, dividendYield: 0.69, beta: 1.24, marketCapLabel: '$169B', plainSummary: 'Operates Booking.com, Priceline, and Kayak for global hotel and flight reservations.' },
  { ticker: 'CMG', name: 'Chipotle Mexican Grill', sector: 'Consumer', assetClass: 'Stock', price: 62.4, dailyChangePct: 0.74, peRatio: 54.8, dividendYield: 0, beta: 1.12, marketCapLabel: '$85B', plainSummary: 'Fast-casual restaurant chain known for customizable burritos and high store-level margins.' },
  { ticker: 'LULU', name: 'Lululemon Athletica', sector: 'Consumer', assetClass: 'Stock', price: 374.2, dailyChangePct: 1.15, peRatio: 27.6, dividendYield: 0, beta: 1.21, marketCapLabel: '$46B', plainSummary: 'Designs technical athletic apparel and yoga wear sold primarily through company stores.' },
  { ticker: 'F', name: 'Ford Motor Company', sector: 'Consumer', assetClass: 'Stock', price: 10.45, dailyChangePct: -0.48, peRatio: 11.2, dividendYield: 5.74, beta: 1.34, marketCapLabel: '$41B', plainSummary: 'Builds F-Series pickup trucks, SUVs, commercial vans, and electric vehicles.' },
  { ticker: 'GM', name: 'General Motors', sector: 'Consumer', assetClass: 'Stock', price: 53.8, dailyChangePct: 0.62, peRatio: 5.8, dividendYield: 0.89, beta: 1.29, marketCapLabel: '$60B', plainSummary: 'Produces Chevrolet, GMC, and Cadillac trucks and SUVs alongside electric platforms.' },
  { ticker: 'TM', name: 'Toyota Motor Corporation', sector: 'Consumer', assetClass: 'Stock', price: 178.4, dailyChangePct: 0.35, peRatio: 8.6, dividendYield: 2.52, beta: 0.74, marketCapLabel: '$242B', plainSummary: 'World’s top-selling automaker leading in gas-electric hybrid vehicles like the Prius and RAV4.' },

  // Healthcare (12)
  { ticker: 'LLY', name: 'Eli Lilly and Company', sector: 'Healthcare', assetClass: 'Stock', price: 794.5, dailyChangePct: 1.34, peRatio: 64.2, dividendYield: 0.65, beta: 0.62, marketCapLabel: '$754B', plainSummary: 'Pharmaceutical leader developing metabolic, diabetes, oncology, and immunology medicines.' },
  { ticker: 'UNH', name: 'UnitedHealth Group', sector: 'Healthcare', assetClass: 'Stock', price: 538.4, dailyChangePct: -0.88, peRatio: 20.4, dividendYield: 1.56, beta: 0.68, marketCapLabel: '$495B', plainSummary: 'Largest US health insurer and operator of Optum clinics and pharmacy services.' },
  { ticker: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare', assetClass: 'Stock', price: 154.8, dailyChangePct: 0.31, peRatio: 15.8, dividendYield: 3.22, beta: 0.55, marketCapLabel: '$372B', plainSummary: 'Global healthcare giant producing prescription medicines and surgical medical devices.' },
  { ticker: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare', assetClass: 'Stock', price: 176.2, dailyChangePct: 0.48, peRatio: 22.9, dividendYield: 3.72, beta: 0.61, marketCapLabel: '$311B', plainSummary: 'Biopharma company marketing immunology, aesthetics, and neuroscience treatments.' },
  { ticker: 'MRK', name: 'Merck & Co.', sector: 'Healthcare', assetClass: 'Stock', price: 101.8, dailyChangePct: -0.32, peRatio: 14.5, dividendYield: 3.18, beta: 0.48, marketCapLabel: '$257B', plainSummary: 'Develops oncology therapies, vaccines, and animal health pharmaceuticals worldwide.' },
  { ticker: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare', assetClass: 'Stock', price: 25.9, dailyChangePct: 0.15, peRatio: 13.8, dividendYield: 6.48, beta: 0.64, marketCapLabel: '$146B', plainSummary: 'Produces vaccines, cardiovascular drugs, and oncology treatments with a high dividend yield.' },
  { ticker: 'TMO', name: 'Thermo Fisher Scientific', sector: 'Healthcare', assetClass: 'Stock', price: 532.0, dailyChangePct: 0.42, peRatio: 29.4, dividendYield: 0.29, beta: 0.84, marketCapLabel: '$203B', plainSummary: 'Supplies lab instruments, test kits, and reagents to biotech researchers and hospitals.' },
  { ticker: 'ABT', name: 'Abbott Laboratories', sector: 'Healthcare', assetClass: 'Stock', price: 114.9, dailyChangePct: 0.28, peRatio: 25.1, dividendYield: 1.92, beta: 0.72, marketCapLabel: '$199B', plainSummary: 'Makes continuous glucose monitors, heart stents, diagnostic tests, and nutrition formulas.' },
  { ticker: 'AMGN', name: 'Amgen Inc.', sector: 'Healthcare', assetClass: 'Stock', price: 274.6, dailyChangePct: -0.41, peRatio: 18.7, dividendYield: 3.28, beta: 0.59, marketCapLabel: '$147B', plainSummary: 'Biotechnology pioneer producing biologic drugs for bone health, heart disease, and cancer.' },
  { ticker: 'ISRG', name: 'Intuitive Surgical', sector: 'Healthcare', assetClass: 'Stock', price: 548.3, dailyChangePct: 1.12, peRatio: 72.5, dividendYield: 0, beta: 1.16, marketCapLabel: '$195B', plainSummary: 'Builds da Vinci surgical robots used by hospitals for minimally invasive procedures.' },
  { ticker: 'CVS', name: 'CVS Health Corporation', sector: 'Healthcare', assetClass: 'Stock', price: 48.6, dailyChangePct: -0.65, peRatio: 9.8, dividendYield: 5.47, beta: 0.69, marketCapLabel: '$61B', plainSummary: 'Operates neighborhood pharmacies, Aetna health insurance plans, and pharmacy benefit management.' },
  { ticker: 'BMY', name: 'Bristol-Myers Squibb', sector: 'Healthcare', assetClass: 'Stock', price: 57.4, dailyChangePct: 0.37, peRatio: 12.6, dividendYield: 4.32, beta: 0.51, marketCapLabel: '$116B', plainSummary: 'Pharmaceutical firm focusing on blood thinners, immunology, and cancer medications.' },

  // Financials (14)
  { ticker: 'BRK.B', name: 'Berkshire Hathaway (Class B)', sector: 'Financials', assetClass: 'Stock', price: 468.5, dailyChangePct: 0.25, peRatio: 21.6, dividendYield: 0, beta: 0.85, marketCapLabel: '$1.01T', plainSummary: 'Diversified holding company owning GEICO insurance, BNSF railroad, energy utilities, and cash reserves.' },
  { ticker: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financials', assetClass: 'Stock', price: 242.1, dailyChangePct: 0.92, peRatio: 13.4, dividendYield: 2.08, beta: 1.07, marketCapLabel: '$685B', plainSummary: 'Largest US bank serving everyday depositors, credit cards, small businesses, and corporations.' },
  { ticker: 'V', name: 'Visa Inc.', sector: 'Financials', assetClass: 'Stock', price: 316.4, dailyChangePct: 0.64, peRatio: 30.8, dividendYield: 0.74, beta: 0.93, marketCapLabel: '$628B', plainSummary: 'Operates the world’s largest card payment network, earning tiny fees on billions of swipes.' },
  { ticker: 'MA', name: 'Mastercard Incorporated', sector: 'Financials', assetClass: 'Stock', price: 528.9, dailyChangePct: 0.58, peRatio: 36.4, dividendYield: 0.51, beta: 1.01, marketCapLabel: '$487B', plainSummary: 'Global electronic payments network connecting shoppers, merchants, and banks worldwide.' },
  { ticker: 'BAC', name: 'Bank of America', sector: 'Financials', assetClass: 'Stock', price: 45.8, dailyChangePct: 0.78, peRatio: 13.9, dividendYield: 2.27, beta: 1.24, marketCapLabel: '$352B', plainSummary: 'Major consumer and commercial bank serving tens of millions of US checking and Merrill accounts.' },
  { ticker: 'WFC', name: 'Wells Fargo & Company', sector: 'Financials', assetClass: 'Stock', price: 71.9, dailyChangePct: 0.85, peRatio: 13.1, dividendYield: 2.22, beta: 1.15, marketCapLabel: '$239B', plainSummary: 'National bank focused on consumer checking, mortgages, and commercial lending.' },
  { ticker: 'GS', name: 'Goldman Sachs Group', sector: 'Financials', assetClass: 'Stock', price: 584.2, dailyChangePct: 1.14, peRatio: 16.5, dividendYield: 2.05, beta: 1.28, marketCapLabel: '$184B', plainSummary: 'Advises corporations on mergers, stock offerings, and manages institutional wealth.' },
  { ticker: 'MS', name: 'Morgan Stanley', sector: 'Financials', assetClass: 'Stock', price: 127.6, dailyChangePct: 0.91, peRatio: 17.8, dividendYield: 2.9, beta: 1.22, marketCapLabel: '$205B', plainSummary: 'Combines investment banking with one of the world’s largest wealth management franchises.' },
  { ticker: 'BLK', name: 'BlackRock Inc.', sector: 'Financials', assetClass: 'Stock', price: 1038.0, dailyChangePct: 0.72, peRatio: 24.4, dividendYield: 1.96, beta: 1.19, marketCapLabel: '$161B', plainSummary: 'World’s largest asset manager, running iShares ETFs and retirement funds.' },
  { ticker: 'AXP', name: 'American Express', sector: 'Financials', assetClass: 'Stock', price: 298.4, dailyChangePct: 0.66, peRatio: 21.5, dividendYield: 0.94, beta: 1.18, marketCapLabel: '$210B', plainSummary: 'Issues premium travel and business credit cards while running its own merchant network.' },
  { ticker: 'SCHW', name: 'Charles Schwab Corp.', sector: 'Financials', assetClass: 'Stock', price: 78.9, dailyChangePct: 0.54, peRatio: 25.1, dividendYield: 1.27, beta: 1.09, marketCapLabel: '$144B', plainSummary: 'Major retail brokerage and custodian managing trillions in everyday investor accounts.' },
  { ticker: 'PYPL', name: 'PayPal Holdings', sector: 'Financials', assetClass: 'Stock', price: 88.4, dailyChangePct: 1.08, peRatio: 19.2, dividendYield: 0, beta: 1.42, marketCapLabel: '$89B', plainSummary: 'Digital wallet and online checkout network operating PayPal and Venmo.' },
  { ticker: 'COIN', name: 'Coinbase Global', sector: 'Financials', assetClass: 'Stock', price: 298.0, dailyChangePct: -2.45, peRatio: 41.0, dividendYield: 0, beta: 2.25, marketCapLabel: '$74B', plainSummary: 'Regulated digital-asset exchange whose trading fees swing sharply with cryptocurrency prices.' },
  { ticker: 'SOFI', name: 'SoFi Technologies', sector: 'Financials', assetClass: 'Stock', price: 16.2, dailyChangePct: 1.92, peRatio: 68.0, dividendYield: 0, beta: 1.78, marketCapLabel: '$17B', plainSummary: 'Online bank offering high-yield checking, student/personal loans, and investing in one app.' },

  // Industrials (11)
  { ticker: 'CAT', name: 'Caterpillar Inc.', sector: 'Industrials', assetClass: 'Stock', price: 382.4, dailyChangePct: 0.48, peRatio: 17.2, dividendYield: 1.48, beta: 1.09, marketCapLabel: '$185B', plainSummary: 'Builds yellow excavators, bulldozers, mining trucks, and backup power generators.' },
  { ticker: 'BA', name: 'The Boeing Company', sector: 'Industrials', assetClass: 'Stock', price: 168.5, dailyChangePct: -1.14, peRatio: null, dividendYield: 0, beta: 1.46, marketCapLabel: '$126B', plainSummary: 'Designs commercial passenger jets, defense aircraft, and space systems.' },
  { ticker: 'GE', name: 'GE Aerospace', sector: 'Industrials', assetClass: 'Stock', price: 172.8, dailyChangePct: 0.88, peRatio: 32.4, dividendYield: 0.65, beta: 1.18, marketCapLabel: '$186B', plainSummary: 'Builds and services jet engines powering the majority of commercial airline flights.' },
  { ticker: 'HON', name: 'Honeywell International', sector: 'Industrials', assetClass: 'Stock', price: 226.9, dailyChangePct: 0.34, peRatio: 25.8, dividendYield: 1.99, beta: 0.96, marketCapLabel: '$147B', plainSummary: 'Supplies cockpit avionics, factory automation, and commercial building controls.' },
  { ticker: 'UPS', name: 'United Parcel Service', sector: 'Industrials', assetClass: 'Stock', price: 129.4, dailyChangePct: -0.29, peRatio: 18.6, dividendYield: 5.04, beta: 1.04, marketCapLabel: '$110B', plainSummary: 'Delivers millions of packages daily across ground trucks and cargo aircraft.' },
  { ticker: 'FDX', name: 'FedEx Corporation', sector: 'Industrials', assetClass: 'Stock', price: 284.2, dailyChangePct: 0.51, peRatio: 16.4, dividendYield: 1.94, beta: 1.16, marketCapLabel: '$69B', plainSummary: 'Global express air freight and ground parcel shipping network.' },
  { ticker: 'LMT', name: 'Lockheed Martin', sector: 'Industrials', assetClass: 'Stock', price: 504.6, dailyChangePct: 0.22, peRatio: 18.9, dividendYield: 2.61, beta: 0.52, marketCapLabel: '$119B', plainSummary: 'Aerospace and defense contractor building F-35 aircraft, radar, and satellite systems.' },
  { ticker: 'RTX', name: 'RTX Corporation', sector: 'Industrials', assetClass: 'Stock', price: 118.4, dailyChangePct: 0.41, peRatio: 24.5, dividendYield: 2.13, beta: 0.68, marketCapLabel: '$158B', plainSummary: 'Combines Pratt & Whitney jet engines, Collins Aerospace parts, and defense electronics.' },
  { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials', assetClass: 'Stock', price: 438.9, dailyChangePct: 0.63, peRatio: 17.5, dividendYield: 1.48, beta: 1.05, marketCapLabel: '$119B', plainSummary: 'Manufactures John Deere tractors, combines, and precision farming software.' },
  { ticker: 'DAL', name: 'Delta Air Lines', sector: 'Industrials', assetClass: 'Stock', price: 62.4, dailyChangePct: 0.96, peRatio: 8.9, dividendYield: 0.96, beta: 1.38, marketCapLabel: '$40B', plainSummary: 'Major US airline earning revenue from passenger fares, cargo, and co-branded credit cards.' },
  { ticker: 'UAL', name: 'United Airlines Holdings', sector: 'Industrials', assetClass: 'Stock', price: 96.8, dailyChangePct: 1.24, peRatio: 9.4, dividendYield: 0, beta: 1.48, marketCapLabel: '$32B', plainSummary: 'Operates domestic and international passenger flights from major US coastal hubs.' },

  // Energy (6)
  { ticker: 'XOM', name: 'Exxon Mobil Corporation', sector: 'Energy', assetClass: 'Stock', price: 116.75, dailyChangePct: -0.61, peRatio: 14.1, dividendYield: 3.38, beta: 0.89, marketCapLabel: '$512B', plainSummary: 'Integrated energy producer extracting, refining, and distributing oil and natural gas.' },
  { ticker: 'CVX', name: 'Chevron Corporation', sector: 'Energy', assetClass: 'Stock', price: 152.4, dailyChangePct: -0.44, peRatio: 15.6, dividendYield: 4.28, beta: 0.86, marketCapLabel: '$274B', plainSummary: 'Global oil and natural gas producer with decades of consecutive dividend increases.' },
  { ticker: 'COP', name: 'ConocoPhillips', sector: 'Energy', assetClass: 'Stock', price: 102.8, dailyChangePct: -0.78, peRatio: 13.2, dividendYield: 3.04, beta: 1.08, marketCapLabel: '$133B', plainSummary: 'Independent oil and natural gas exploration company operating across North America and Europe.' },
  { ticker: 'SLB', name: 'SLB (Schlumberger)', sector: 'Energy', assetClass: 'Stock', price: 41.2, dailyChangePct: -0.52, peRatio: 13.1, dividendYield: 2.67, beta: 1.26, marketCapLabel: '$58B', plainSummary: 'Provides drilling engineering, subsurface sensors, and field technology to oil producers.' },
  { ticker: 'EOG', name: 'EOG Resources', sector: 'Energy', assetClass: 'Stock', price: 126.4, dailyChangePct: -0.38, peRatio: 10.6, dividendYield: 3.09, beta: 1.12, marketCapLabel: '$71B', plainSummary: 'Low-cost US crude oil and natural gas producer returning cash via dividends.' },
  { ticker: 'OXY', name: 'Occidental Petroleum', sector: 'Energy', assetClass: 'Stock', price: 50.1, dailyChangePct: -0.82, peRatio: 14.8, dividendYield: 1.76, beta: 1.29, marketCapLabel: '$47B', plainSummary: 'Oil, gas, and chemical producer operating across the Permian Basin and Gulf Coast.' },

  // Real Estate (5)
  { ticker: 'PLD', name: 'Prologis Inc.', sector: 'Real Estate', assetClass: 'Stock', price: 112.4, dailyChangePct: 0.35, peRatio: 32.1, dividendYield: 3.42, beta: 0.94, marketCapLabel: '$104B', plainSummary: 'Real estate trust owning massive logistics warehouses leased to e-commerce and delivery firms.' },
  { ticker: 'AMT', name: 'American Tower Corp.', sector: 'Real Estate', assetClass: 'Stock', price: 196.8, dailyChangePct: 0.48, peRatio: 34.8, dividendYield: 3.29, beta: 0.81, marketCapLabel: '$92B', plainSummary: 'Owns and leases wireless cell towers to mobile carriers under long-term rent contracts.' },
  { ticker: 'O', name: 'Realty Income Corp.', sector: 'Real Estate', assetClass: 'Stock', price: 56.2, dailyChangePct: 0.24, peRatio: 42.5, dividendYield: 5.62, beta: 0.72, marketCapLabel: '$49B', plainSummary: 'Collects rent from 15,000+ retail properties and pays out monthly cash dividends.' },
  { ticker: 'SPG', name: 'Simon Property Group', sector: 'Real Estate', assetClass: 'Stock', price: 174.5, dailyChangePct: 0.39, peRatio: 23.4, dividendYield: 4.81, beta: 1.14, marketCapLabel: '$57B', plainSummary: 'Largest US owner of premier shopping malls, outlet centers, and dining destinations.' },
  { ticker: 'EQIX', name: 'Equinix Inc.', sector: 'Real Estate', assetClass: 'Stock', price: 938.0, dailyChangePct: 0.71, peRatio: 68.4, dividendYield: 1.82, beta: 0.83, marketCapLabel: '$91B', plainSummary: 'Operates secure interconnected data-center buildings leased to cloud providers and networks.' },

  // Utilities (4)
  { ticker: 'NEE', name: 'NextEra Energy Inc.', sector: 'Utilities', assetClass: 'Stock', price: 74.6, dailyChangePct: 0.28, peRatio: 21.8, dividendYield: 2.76, beta: 0.58, marketCapLabel: '$153B', plainSummary: 'Operates Florida’s main electric utility alongside the largest wind and solar generation fleet.' },
  { ticker: 'SO', name: 'The Southern Company', sector: 'Utilities', assetClass: 'Stock', price: 86.2, dailyChangePct: 0.16, peRatio: 20.9, dividendYield: 3.34, beta: 0.49, marketCapLabel: '$94B', plainSummary: 'Regulated electric and natural gas utility serving millions of homes across the US Southeast.' },
  { ticker: 'DUK', name: 'Duke Energy Corporation', sector: 'Utilities', assetClass: 'Stock', price: 112.8, dailyChangePct: 0.19, peRatio: 19.2, dividendYield: 3.71, beta: 0.46, marketCapLabel: '$87B', plainSummary: 'Provides electricity and gas service across the Carolinas, Florida, and the Midwest.' },
  { ticker: 'D', name: 'Dominion Energy Inc.', sector: 'Utilities', assetClass: 'Stock', price: 56.4, dailyChangePct: 0.11, peRatio: 21.4, dividendYield: 4.73, beta: 0.54, marketCapLabel: '$47B', plainSummary: 'Regulated electric power utility serving Virginia’s dense residential and data-center corridor.' },
];

function riskFromBeta(beta: number): RiskLevel {
  if (beta <= 0.85) return 'Low';
  if (beta <= 1.35) return 'Moderate';
  return 'High';
}

function buildAssetFromDef(def: CompactStockDef, index: number): StockAsset {
  const previousClose = Number((def.price / (1 + def.dailyChangePct / 100)).toFixed(2));
  const annualDrift = def.beta >= 1.2 ? 0.14 : def.beta >= 0.85 ? 0.1 : 0.06;
  const history = buildHistorySeries(def.price, 200 + index * 17, Math.max(0.35, def.beta), annualDrift);
  if (history['1D'].length > 0) {
    history['1D'][0] = { ...history['1D'][0], price: previousClose };
  }

  const peText = def.peRatio
    ? `Investors pay about $${def.peRatio.toFixed(0)} for every $1 of annual company profit.`
    : def.assetClass === 'ETF'
      ? 'Priced directly from the underlying basket of holdings inside this fund.'
      : 'Currently valued on future revenue expansion rather than steady past profits.';

  return {
    ticker: def.ticker,
    name: def.name,
    sector: def.sector,
    assetClass: def.assetClass,
    price: def.price,
    openPrice: previousClose,
    previousClose,
    peRatio: def.peRatio,
    dividendYield: def.dividendYield,
    beta: def.beta,
    marketCapLabel: def.marketCapLabel,
    riskLevel: riskFromBeta(def.beta),
    plainSummary: def.plainSummary,
    plainValuation: peText,
    moveReasonUp: `${def.sector} sentiment improved today as buyers stepped into ${def.ticker}.`,
    moveReasonDown: `Mild pullback across ${def.sector.toLowerCase()} names weighed on ${def.ticker} today.`,
    advisorNote:
      def.assetClass === 'ETF'
        ? `Diversified ${def.sector.toLowerCase()} fund—helpful for spreading risk across many companies at once.`
        : def.beta > 1.35
          ? 'Higher day-to-day price swings; keep position sizing smaller relative to core index funds.'
          : def.dividendYield >= 2.5
            ? 'Adds steady dividend income and helps cushion your portfolio on rocky market days.'
            : 'Established industry participant that pairs well with a broad index ETF core.',
    history,
  };
}

export function buildCustomStockAsset(
  rawTicker: string,
  customName: string,
  sector: AssetSector,
  startingPrice: number
): StockAsset {
  const ticker = rawTicker.trim().toUpperCase().slice(0, 8);
  const price = Number(Math.max(1, startingPrice).toFixed(2));
  let hash = 0;
  for (let i = 0; i < ticker.length; i++) {
    hash = (hash * 31 + ticker.charCodeAt(i)) % 100000;
  }
  const beta = Number((0.85 + (hash % 75) / 100).toFixed(2));
  const dividendYield = sector === 'Utilities' || sector === 'Energy' ? 2.4 : 0.6;
  return buildAssetFromDef(
    {
      ticker,
      name: customName.trim() || `${ticker} Corp.`,
      sector,
      assetClass: 'Stock',
      price,
      dailyChangePct: Number((((hash % 30) - 12) / 10).toFixed(2)),
      peRatio: Number((18 + (hash % 24)).toFixed(1)),
      dividendYield,
      beta,
      marketCapLabel: 'Custom Ticker',
      plainSummary: `User-added ${sector.toLowerCase()} stock (${ticker}) tracked and traded inside StockSim.`,
    },
    900 + hash
  );
}

export const INITIAL_MARKET_ASSETS: StockAsset[] = COMPACT_UNIVERSE.map((def, idx) =>
  buildAssetFromDef(def, idx)
);

export const INITIAL_PORTFOLIO_STATE: PortfolioState = {
  cash: 26450.0,
  holdings: [
    { ticker: 'VTI', shares: 130, averageCost: 268.5 },
    { ticker: 'AAPL', shares: 85, averageCost: 211.2 },
    { ticker: 'COST', shares: 12, averageCost: 845.0 },
    { ticker: 'JNJ', shares: 58, averageCost: 149.4 },
  ],
  orders: [
    {
      id: 'ord-seed-1',
      ticker: 'VTI',
      side: 'BUY',
      orderType: 'MARKET',
      status: 'FILLED',
      shares: 130,
      pricePerShare: 268.5,
      totalAmount: 34905.0,
      createdAt: '2026-09-14T10:15:00Z',
      note: 'Core US market allocation',
    },
    {
      id: 'ord-seed-2',
      ticker: 'AAPL',
      side: 'BUY',
      orderType: 'MARKET',
      status: 'FILLED',
      shares: 85,
      pricePerShare: 211.2,
      totalAmount: 17952.0,
      createdAt: '2026-10-03T14:22:00Z',
      note: 'Technology sleeve',
    },
    {
      id: 'ord-seed-3',
      ticker: 'COST',
      side: 'BUY',
      orderType: 'MARKET',
      status: 'FILLED',
      shares: 12,
      pricePerShare: 845.0,
      totalAmount: 10140.0,
      createdAt: '2026-10-21T11:05:00Z',
      note: 'Consumer defensive growth',
    },
    {
      id: 'ord-seed-4',
      ticker: 'JNJ',
      side: 'BUY',
      orderType: 'MARKET',
      status: 'FILLED',
      shares: 58,
      pricePerShare: 149.4,
      totalAmount: 8665.2,
      createdAt: '2026-11-12T15:40:00Z',
      note: 'Healthcare dividend anchor',
    },
  ],
  cashTransactions: [
    {
      id: 'cash-seed-1',
      type: 'DEPOSIT',
      amount: 98112.2,
      createdAt: '2026-09-10T09:00:00Z',
      note: 'Opening account funding',
    },
  ],
  watchlist: ['VOO', 'SCHD', 'MSFT', 'NVDA', 'TSLA', 'AMZN'],
  goal: {
    title: 'Financial Independence Reserve',
    targetAmount: 250000,
    monthlyContribution: 1250,
    targetYears: 8,
    riskPreference: 'Balanced',
  },
  marketDayOffset: 0,
  purchasedItemIds: [],
  storePurchases: [],
  totalDividendsEarned: 0,
  activeEvent: null,
  privateClientTheme: false,
  customTickers: [],
  dayTradeRealizedPL: 0,
  dayTradesCount: 0,
  businesses: [],
  totalBusinessProfit: 0,
  playerName: 'You (Investor)',
  playerBio:
    'Disciplined builder compounding S&P 500 index funds, dividend stocks, and global ventures.',
  homeRegionId: 'austin',
  earnedAwards: [],
  lifeNumber: 1,
  itemLocations: {},
};
