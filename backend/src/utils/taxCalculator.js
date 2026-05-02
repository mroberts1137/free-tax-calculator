const { fetchIRSTaxRates } = require('./irsFetcher');

/**
 * Calculate federal income tax for a tax return
 * @param {Object} taxReturn - The tax return document
 * @returns {Object} Calculated values
 */
const calculateTax = (taxReturn) => {
  try {
    // Get tax rates for the year (using cached/default for now)
    const rates = getTaxRates(taxReturn.year);

    // Step 1: Calculate Gross Income
    const grossIncome = calculateGrossIncome(taxReturn);

    // Step 2: Calculate Adjusted Gross Income (AGI)
    // For now, AGI = Gross Income (no adjustments implemented yet)
    const adjustedGrossIncome = grossIncome;

    // Step 3: Calculate Taxable Income
    const { taxableIncome, deductionUsed } = calculateTaxableIncome(
      adjustedGrossIncome,
      taxReturn.filingStatus,
      taxReturn.deductions,
      rates
    );

    // Step 4: Calculate Income Tax
    const incomeTax = calculateIncomeTax(
      taxableIncome,
      taxReturn.filingStatus,
      rates
    );

    // Step 5: Calculate Total Credits
    const totalTaxCredits = calculateCredits(taxReturn.credits);

    // Step 6: Calculate Net Tax
    const netTax = Math.max(0, incomeTax - totalTaxCredits);

    // Step 7: Calculate Refund or Amount Owed
    const totalWithheld = taxReturn.w2?.federalTaxWithheld || 0;
    const refundOrOwed = totalWithheld - netTax;

    return {
      grossIncome: roundToNearest(grossIncome),
      adjustedGrossIncome: roundToNearest(adjustedGrossIncome),
      taxableIncome: roundToNearest(taxableIncome),
      incomeTax: roundToNearest(incomeTax),
      totalTaxCredits: roundToNearest(totalTaxCredits),
      netTax: roundToNearest(netTax),
      refundOrOwed: roundToNearest(refundOrOwed),
      deductionUsed,
      filingStatus: taxReturn.filingStatus,
      year: taxReturn.year
    };
  } catch (err) {
    throw new Error(`Tax calculation failed: ${err.message}`);
  }
};

/**
 * Calculate Gross Income from all sources
 */
const calculateGrossIncome = (taxReturn) => {
  let income = 0;

  // W-2 Wages
  income += taxReturn.w2?.wages || 0;

  // Additional income sources
  const additionalIncome = taxReturn.additionalIncome || {};
  income += additionalIncome.interestIncome || 0;
  income += additionalIncome.dividendIncome || 0;
  income += additionalIncome.businessIncome || 0;
  income += additionalIncome.rentalIncome || 0;
  income += additionalIncome.capitalGains || 0;
  income += additionalIncome.unemploymentIncome || 0;
  income += additionalIncome.otherIncome || 0;

  return income;
};

/**
 * Calculate Taxable Income after deductions
 */
const calculateTaxableIncome = (agi, filingStatus, deductions, rates) => {
  let deductionAmount = 0;
  let deductionUsed = 'standard';

  if (deductions?.standardDeduction !== false) {
    // Use standard deduction
    deductionAmount = rates.standardDeductions[filingStatus] || 0;
  } else if (deductions?.itemizedDeductions) {
    // Calculate itemized deductions
    const itemized = deductions.itemizedDeductions;
    const totalItemized =
      (itemized.medicalExpenses || 0) +
      (itemized.stateTaxes || 0) +
      (itemized.propertyTaxes || 0) +
      (itemized.mortgageInterest || 0) +
      (itemized.charitableDonations || 0) +
      (itemized.otherItemized || 0);

    // Use itemized if greater than standard
    const standardDed = rates.standardDeductions[filingStatus] || 0;
    if (totalItemized > standardDed) {
      deductionAmount = totalItemized;
      deductionUsed = 'itemized';
    } else {
      deductionAmount = standardDed;
      deductionUsed = 'standard';
    }
  }

  const taxableIncome = Math.max(0, agi - deductionAmount);

  return { taxableIncome, deductionUsed, deductionAmount };
};

/**
 * Calculate income tax using progressive tax brackets
 */
const calculateIncomeTax = (taxableIncome, filingStatus, rates) => {
  const brackets = rates.taxBrackets[filingStatus] || [];

  if (brackets.length === 0) {
    throw new Error(
      `No tax brackets defined for filing status: ${filingStatus}`
    );
  }

  let tax = 0;
  let remainingIncome = taxableIncome;

  for (const bracket of brackets) {
    if (remainingIncome <= 0) break;

    const bracketWidth = bracket.max - bracket.min;
    const taxableInBracket = Math.min(remainingIncome, bracketWidth);

    tax += taxableInBracket * bracket.rate;
    remainingIncome -= taxableInBracket;
  }

  return tax;
};

/**
 * Calculate total tax credits
 */
const calculateCredits = (credits) => {
  if (!credits) return 0;

  let totalCredits = 0;
  totalCredits += credits.childTaxCredit || 0;
  totalCredits += credits.earnedIncomeCredit || 0;
  totalCredits += credits.otherCredits || 0;

  return totalCredits;
};

/**
 * Get tax rates for a specific year
 * This should fetch from IRS, but for now returns cached rates
 */
const getTaxRates = (year) => {
  // Hardcoded 2023 rates as fallback
  // In production, this should fetch and cache from IRS

  const ratesByYear = {
    2023: {
      year: 2023,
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
        married_separate: [
          { min: 0, max: 11000, rate: 0.1 },
          { min: 11001, max: 44725, rate: 0.12 },
          { min: 44726, max: 95375, rate: 0.22 },
          { min: 95376, max: 182100, rate: 0.24 },
          { min: 182101, max: 231250, rate: 0.32 },
          { min: 231251, max: 346875, rate: 0.35 },
          { min: 346876, max: Infinity, rate: 0.37 }
        ],
        head_household: [
          { min: 0, max: 15700, rate: 0.1 },
          { min: 15701, max: 59850, rate: 0.12 },
          { min: 59851, max: 95350, rate: 0.22 },
          { min: 95351, max: 182100, rate: 0.24 },
          { min: 182101, max: 231250, rate: 0.32 },
          { min: 231251, max: 578100, rate: 0.35 },
          { min: 578101, max: Infinity, rate: 0.37 }
        ],
        qualifying_widow: [
          { min: 0, max: 22000, rate: 0.1 },
          { min: 22001, max: 89450, rate: 0.12 },
          { min: 89451, max: 190750, rate: 0.22 },
          { min: 190751, max: 364200, rate: 0.24 },
          { min: 364201, max: 462500, rate: 0.32 },
          { min: 462501, max: 693750, rate: 0.35 },
          { min: 693751, max: Infinity, rate: 0.37 }
        ]
      }
    },
    2024: {
      year: 2024,
      standardDeductions: {
        single: 14600,
        married_joint: 29200,
        married_separate: 14600,
        head_household: 21900,
        qualifying_widow: 29200
      },
      taxBrackets: {
        single: [
          { min: 0, max: 11600, rate: 0.1 },
          { min: 11601, max: 47150, rate: 0.12 },
          { min: 47151, max: 100525, rate: 0.22 },
          { min: 100526, max: 191950, rate: 0.24 },
          { min: 191951, max: 243725, rate: 0.32 },
          { min: 243726, max: 609350, rate: 0.35 },
          { min: 609351, max: Infinity, rate: 0.37 }
        ],
        married_joint: [
          { min: 0, max: 23200, rate: 0.1 },
          { min: 23201, max: 94300, rate: 0.12 },
          { min: 94301, max: 201050, rate: 0.22 },
          { min: 201051, max: 383900, rate: 0.24 },
          { min: 383901, max: 487450, rate: 0.32 },
          { min: 487451, max: 731200, rate: 0.35 },
          { min: 731201, max: Infinity, rate: 0.37 }
        ],
        married_separate: [
          { min: 0, max: 11600, rate: 0.1 },
          { min: 11601, max: 47150, rate: 0.12 },
          { min: 47151, max: 100525, rate: 0.22 },
          { min: 100526, max: 191950, rate: 0.24 },
          { min: 191951, max: 243725, rate: 0.32 },
          { min: 243726, max: 365600, rate: 0.35 },
          { min: 365601, max: Infinity, rate: 0.37 }
        ],
        head_household: [
          { min: 0, max: 16550, rate: 0.1 },
          { min: 16551, max: 63100, rate: 0.12 },
          { min: 63101, max: 100500, rate: 0.22 },
          { min: 100501, max: 191950, rate: 0.24 },
          { min: 191951, max: 243725, rate: 0.32 },
          { min: 243726, max: 609350, rate: 0.35 },
          { min: 609351, max: Infinity, rate: 0.37 }
        ],
        qualifying_widow: [
          { min: 0, max: 23200, rate: 0.1 },
          { min: 23201, max: 94300, rate: 0.12 },
          { min: 94301, max: 201050, rate: 0.22 },
          { min: 201051, max: 383900, rate: 0.24 },
          { min: 383901, max: 487450, rate: 0.32 },
          { min: 487451, max: 731200, rate: 0.35 },
          { min: 731201, max: Infinity, rate: 0.37 }
        ]
      }
    }
  };

  return ratesByYear[year] || ratesByYear[2023];
};

/**
 * Round to nearest cent
 */
const roundToNearest = (value) => {
  return Math.round(value * 100) / 100;
};

module.exports = { calculateTax, getTaxRates };
