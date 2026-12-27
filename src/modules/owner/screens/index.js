import { handoverScreen, paperCheckScreen } from './approvals.js';
import { changeAgentScreen, customerDetailScreen, customersScreen, searchScreen } from './customers.js';
import { overviewScreen, loginScreen } from './home.js';
import { homeDetailScreen, lineDetailScreen, homesScreen, assignHomeScreen } from './homes.js';
import { coachingScreen, commissionRulesScreen, leavingScreen, staffScreen, staffDetailScreen } from './staff.js';

const SCREENS = {
  paperCheck: paperCheckScreen,
  handover: handoverScreen,
  changeAgent: changeAgentScreen,
  home: homeDetailScreen,
  login: loginScreen,
  overview: overviewScreen,
  homes: homesScreen,
  assignHome: assignHomeScreen,
  line: lineDetailScreen,
  customers: customersScreen,
  staff: staffScreen,
  commissionRules: commissionRulesScreen,
  search: searchScreen,
  coaching: coachingScreen,
  agent: staffDetailScreen,
  leaving: leavingScreen,
  customer: customerDetailScreen,
};
export { SCREENS };
