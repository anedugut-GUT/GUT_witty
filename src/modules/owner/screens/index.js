import { handoverScreen, paperCheckScreen } from './approvals.js';
import { changeAgentScreen, customerDetailScreen, customersScreen, searchScreen } from './customers.js';
import { customerListScreen } from './customer-list.js';
import { overviewScreen, loginScreen } from './home.js';
import { homeDetailScreen, lineDetailScreen, homesScreen, assignHomeScreen } from './homes.js';
import { copiesScreen } from './copies.js';
import { measuresScreen } from './measures.js';
import { morningScreen } from './morning.js';
import { pricesScreen } from './prices.js';
import { settingsScreen } from './settings.js';
import { sourcesScreen } from './sources.js';
import { wordsScreen } from './words.js';
import { coachingScreen, commissionRulesScreen, leavingScreen, staffScreen, staffDetailScreen } from './staff.js';

const SCREENS = {
  paperCheck: paperCheckScreen,
  handover: handoverScreen,
  changeAgent: changeAgentScreen,
  home: homeDetailScreen,
  prices: pricesScreen,
  login: loginScreen,
  overview: overviewScreen,
  morning: morningScreen,
  homes: homesScreen,
  assignHome: assignHomeScreen,
  line: lineDetailScreen,
  customers: customersScreen,
  customerList: customerListScreen,
  staff: staffScreen,
  commissionRules: commissionRulesScreen,
  search: searchScreen,
  coaching: coachingScreen,
  agent: staffDetailScreen,
  leaving: leavingScreen,
  customer: customerDetailScreen,
  settings: settingsScreen,
  copies: copiesScreen,
  measures: measuresScreen,
  sources: sourcesScreen,
  words: wordsScreen,
};
export { SCREENS };
