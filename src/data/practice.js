export const PRACTICE_TASKS = [
  { id: 'find', title: 'Find Reliance Industries', hint: 'Open Stock Market, type "Reliance" in the search box and click the company to open its page.', page: 'stocks' },
  { id: 'buy', title: 'Buy 5 virtual shares of Reliance', hint: 'On the Reliance page, keep "Buy" selected in the trading panel, enter 5 shares, press Buy Shares and confirm.', page: 'stocks' },
  { id: 'portfolio', title: 'Open My Portfolio and find your Reliance shares', hint: 'Click "My Portfolio" in the menu. Your Reliance row shows shares owned, average price and profit/loss.', page: 'portfolio' },
  { id: 'sip', title: 'Start a virtual SIP of ₹1,000 per month', hint: 'Open SIP Investment, pick any demo fund and continue, enter ₹1,000 as the monthly amount, keep today as the start date, then review and start the SIP.', page: 'sip', tab: 'start' },
  { id: 'invested', title: 'Find the total amount invested in SIPs', hint: 'Open the "My SIPs" tab, read the "Total invested" card, then type that amount below.', page: 'sip', tab: 'portfolio', answer: true },
  { id: 'txn', title: 'Check your transaction history', hint: 'Open Transactions and look for your Buy and SIP entries.', page: 'transactions' },
]
