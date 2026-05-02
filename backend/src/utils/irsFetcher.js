const https = require('https');

/**
 * Fetch tax rate information from IRS website
 * Note: This is a basic implementation. The actual IRS page structure
 * may require more sophisticated parsing.
 */
const fetchIRSTaxRates = (year) => {
  return new Promise((resolve, reject) => {
    const url = `https://www.irs.gov/publications/p1040`;

    const options = {
      hostname: 'www.irs.gov',
      path: '/publications/p1040',
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TaxCalculatorBot/1.0)',
        Accept: 'text/html'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => (data += chunk));

      res.on('end', () => {
        try {
          // Parse the HTML to extract tax brackets and rates
          // This is a simplified parser - the actual implementation
          // would need to handle the specific HTML structure of the IRS page

          const taxRates = parseTaxRatesFromHTML(data, year);
          resolve(taxRates);
        } catch (err) {
          reject(new Error(`Failed to parse IRS page: ${err.message}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(new Error(`Failed to fetch IRS data: ${err.message}`));
    });

    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });

    req.end();
  });
};

/**
 * Parse tax rates from IRS HTML content
 * This is a placeholder that needs to be adapted based on actual IRS page structure
 */
const parseTaxRatesFromHTML = (html, year) => {
  // For now, return hardcoded 2023 rates as a fallback
  // These should be replaced with actual parsing logic

  const rates = {
    year,
    standardDeductions: {
      single: 13850,
      married_joint: 27700,
      married_separate: 13850,
      head_household: 20800,
      qualifying_widow: 27700
    },
    taxBrackets: {
      single: [
        { min: 0, max: 11000, rate: 0.1 },
        { min: 11001, max: 44725, rate: 0.12 },
        { min: 44726, max: 95375, rate: 0.22 },
        { min: 95376, max: 182100, rate: 0.24 },
        { min: 182101, max: 231250, rate: 0.32 },
        { min: 231251, max: 578125, rate: 0.35 },
        { min: 578126, max: Infinity, rate: 0.37 }
      ],
      married_joint: [
        { min: 0, max: 22000, rate: 0.1 },
        { min: 22001, max: 89450, rate: 0.12 },
        { min: 89451, max: 190750, rate: 0.22 },
        { min: 190751, max: 364200, rate: 0.24 },
        { min: 364201, max: 462500, rate: 0.32 },
        { min: 462501, max: 693750, rate: 0.35 },
        { min: 693751, max: Infinity, rate: 0.37 }
      ],
      // Add other filing statuses...
      married_separate: [],
      head_household: [],
      qualifying_widow: []
    }
  };

  return rates;
};

module.exports = { fetchIRSTaxRates };
