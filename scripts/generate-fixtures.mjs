import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const BLOCKS = {
  rentalBase: {
    text: `RENTAL AGREEMENT
1. Premises. The Landlord leases the apartment at 12 Church Road to the Tenant for an eleven month tenancy. Monthly rent is INR 45,000 payable on the first day of each month.
2. Notice. Either party may terminate with sixty days written notice. The tenant may vacate after giving the same notice and the landlord may terminate on the same terms.
3. Law and records. This lease is governed by the laws of the state. The venue of proceedings is the local court. The entire agreement supersedes all prior agreements. Any amendment must be in writing.`
  },
  rentalMinimal: {
    text: `RENTAL AGREEMENT
1. Rent. The tenant pays monthly rent of INR 30,000 for the premises.
2. Deposit. The landlord holds a security deposit from the tenant.`,
    missing: [
      "RENTAL_NO_TERMINATION_CLAUSE",
      "COMMON_NO_GOVERNING_LAW",
      "COMMON_ENTIRE_AGREEMENT",
      "COMMON_NO_AMENDMENT_WRITING"
    ]
  },
  rDepositHigh: {
    text: `4. Deposit. The Tenant shall pay a security deposit equal to 3 months of rent. The Landlord may hold it for the whole term.`,
    present: ["RENTAL_DEPOSIT_HIGH"],
    missing: ["RENTAL_DEPOSIT_NO_REFUND_TIMELINE"]
  },
  rDepositFair: {
    text: `4. Deposit. The Tenant shall pay a security deposit equal to 1 month of rent. It shall be refunded within 30 days of vacating with an itemised list of deductions.`,
    absent: ["RENTAL_DEPOSIT_HIGH", "RENTAL_DEPOSIT_NO_REFUND_TIMELINE"]
  },
  rDeduction: {
    text: `5. Deductions. Deductions from the security deposit may be made at the sole discretion of the Landlord and no explanation is given.`,
    present: ["RENTAL_DEPOSIT_UNEXPLAINED_DEDUCTIONS", "COMMON_AMBIGUOUS_TERMS"]
  },
  rDeductionFair: {
    text: `5. Deductions. Deductions require an itemised list and a reasonable explanation with receipts.`,
    absent: ["RENTAL_DEPOSIT_UNEXPLAINED_DEDUCTIONS"]
  },
  rLock: {
    text: `6. Exit. The tenant is in a lock-in for 12 months. An early exit penalty of 2 months' rent is payable if the tenant leaves sooner.`,
    present: ["RENTAL_LOCKIN_PENALTY"]
  },
  rLockFair: {
    text: `6. Exit. This tenancy has no lock-in period. Either party may end it on the notice stated above with no charge.`,
    absent: ["RENTAL_LOCKIN_PENALTY"]
  },
  rNoticeAsym: {
    text: `7. Notice. The tenant must give notice of 90 days before vacating. The landlord may terminate at any time without notice.`,
    present: ["RENTAL_NOTICE_ASYMMETRY", "RENTAL_EVICTION_SOLE_DISCRETION"]
  },
  rNoticeFair: {
    text: `7. Notice. The tenant gives 30 days notice. The landlord gives 30 days notice for termination.`,
    absent: ["RENTAL_NOTICE_ASYMMETRY", "RENTAL_EVICTION_SOLE_DISCRETION"]
  },
  rEscalation: {
    text: `8. Rent revision. The monthly rent may increase by 12% each year on the anniversary date.`,
    present: ["RENTAL_ESCALATION_HIGH"]
  },
  rEscalationFair: {
    text: `8. Rent revision. The rent shall not be increased during the term and any change must be agreed by both parties in writing.`,
    absent: ["RENTAL_ESCALATION_HIGH"]
  },
  rEntry: {
    text: `9. Access. The Landlord may enter the premises at any time for inspection.`,
    present: ["RENTAL_ENTRY_NO_NOTICE"]
  },
  rEntryFair: {
    text: `9. Access. The Landlord may enter after reasonable prior notice and with the tenant's consent.`,
    absent: ["RENTAL_ENTRY_NO_NOTICE"]
  },
  rMaintenance: {
    text: `10. Repairs. The tenant is responsible for all repairs and maintenance of the premises.`,
    present: ["RENTAL_MAINTENANCE_TENANT"]
  },
  rMaintenanceFair: {
    text: `10. Repairs. The landlord is responsible for structural repairs and major maintenance of the premises.`,
    absent: ["RENTAL_MAINTENANCE_TENANT"]
  },
  rPainting: {
    text: `11. Exit charges. A painting fee of INR 8,000 is payable at the end of tenancy.`,
    present: ["RENTAL_PAINTING_FEE"]
  },
  rPaintingFair: {
    text: `11. Exit charges. Normal wear and tear is not charged. The landlord repaints at its own expense.`,
    absent: ["RENTAL_PAINTING_FEE"]
  },
  rSublet: {
    text: `12. Subletting. The tenant shall not sublet the premises during the term.`,
    present: ["RENTAL_SUBLET_BAN"]
  },
  rSubletFair: {
    text: `12. Subletting. The tenant may sublet with the prior written consent of the landlord.`,
    absent: ["RENTAL_SUBLET_BAN"]
  },
  rUtilities: {
    text: `13. Utilities. Society charges are payable by the tenant as demanded.`,
    present: ["RENTAL_UTILITY_CHARGES_VAGUE"]
  },
  rUtilitiesFair: {
    text: `13. Utilities. Electricity and water charges are payable as per actual bill and meter reading.`,
    absent: ["RENTAL_UTILITY_CHARGES_VAGUE"]
  },
  rStamp: {
    text: `14. Stamp duty. Stamp duty shall be borne by the tenant.`,
    present: ["RENTAL_STAMP_DUTY_TENANT"]
  },
  rRegistration: {
    text: `15. Registration. Registration charges shall be borne by the tenant.`,
    present: ["RENTAL_REGISTRATION_TENANT", "RENTAL_STAMP_DUTY_TENANT"]
  },
  rPolice: {
    text: `16. Verification. Police verification charges shall be borne by the tenant.`,
    present: ["RENTAL_POLICE_VERIFICATION_COST"]
  },
  rEvict: {
    text: `17. Eviction. The landlord may evict the tenant at any time at its sole discretion.`,
    present: ["RENTAL_EVICTION_SOLE_DISCRETION", "COMMON_AMBIGUOUS_TERMS"]
  },

  employmentBase: {
    text: `APPOINTMENT LETTER
1. Role. The Employee is appointed as Product Designer with effect from 01/07/2026.
2. Compensation. The fixed monthly salary is INR 90,000 and the annual CTC is INR 10.8 lakh.
3. Notice. Either party may end employment with 30 days notice or pay in lieu. Notice period can be bought out.
4. Law and records. This employment is governed by the laws of the state. The entire agreement supersedes prior agreements. Amendments must be in writing.
5. Grievance. A grievance process is available for the employee.`
  },
  employmentMinimal: {
    text: `EMPLOYMENT OFFER
1. Role. The Employee is appointed as Analyst.
2. Place of work. The office is in Chennai.`,
    missing: [
      "EMP_NO_WRITTEN_SALARY",
      "EMP_NO_GRIEVANCE",
      "COMMON_NO_GOVERNING_LAW",
      "COMMON_ENTIRE_AGREEMENT",
      "COMMON_NO_AMENDMENT_WRITING"
    ]
  },
  eNoticeFair: {
    text: `6. Notice. The notice period may be bought out by paying in lieu of service.`,
    absent: ["EMP_NOTICE_UNPAID_SERVE", "EMP_NOTICE_LONG"]
  },
  eNoticeServe: {
    text: `6. Notice. The notice period must be served in full and cannot be bought out.`,
    present: ["EMP_NOTICE_UNPAID_SERVE"]
  },
  eNoticeLong: {
    text: `6. Notice. The notice period is 90 days and must be served before leaving.`,
    present: ["EMP_NOTICE_LONG", "EMP_NOTICE_UNPAID_SERVE"]
  },
  eBond: {
    text: `7. Service bond. The Employee must serve 18 months or repay training cost of INR 150,000. The entire amount is non-refundable.`,
    present: ["EMP_BOND_HARSH"]
  },
  eBondFair: {
    text: `7. Training. The employee may leave with 30 days notice. No service bond applies and no training cost is recovered.`,
    absent: ["EMP_BOND_HARSH"]
  },
  eNoncompete: {
    text: `8. Non-compete. For 2 years after leaving, the employee shall not work for any competitor anywhere in India.`,
    present: ["EMP_NONCOMPETE_BROAD"]
  },
  eNoncompeteFair: {
    text: `8. Restrictions. The employee may work elsewhere after leaving, subject only to confidentiality of company information.`,
    absent: ["EMP_NONCOMPETE_BROAD"]
  },
  eNonsolicit: {
    text: `9. Non-solicit. The employee shall not solicit any clients or employees after leaving.`,
    present: ["EMP_NONSOLICIT_BROAD"]
  },
  eVariable: {
    text: `10. Variable pay. The employee may receive 30% variable pay at sole discretion and it is not guaranteed.`,
    present: ["EMP_VARIABLE_PAY_DISCRETION"]
  },
  eVariableFair: {
    text: `10. Variable pay. A guaranteed performance bonus of 10% is paid quarterly.`,
    absent: ["EMP_VARIABLE_PAY_DISCRETION"]
  },
  eProbation: {
    text: `11. Probation. The probation period may be extended at the discretion of management.`,
    present: ["EMP_PROBATION_EXTEND"]
  },
  eSalaryWithhold: {
    text: `12. Withholding. The employer may withhold salary pending clearance.`,
    present: ["EMP_SALARY_WITHHOLD"]
  },
  ePolicy: {
    text: `13. Policies. The company may modify the handbook at any time without notice.`,
    present: ["EMP_UNILATERAL_POLICY"]
  },
  eIp: {
    text: `14. Intellectual property. The company owns all inventions created by you outside working hours.`,
    present: ["EMP_IP_OVERREACH"]
  },
  eRelocation: {
    text: `15. Transfer. The company may transfer you to any location at its discretion.`,
    present: ["EMP_RELOCATION_TRANSFER"]
  },
  eDocuments: {
    text: `16. Documents. Original certificates are retained by the employer.`,
    present: ["EMP_DOCUMENT_RETENTION"]
  },
  eFnf: {
    text: `17. Final settlement. Full and final settlement will be paid after completion of clearance and at the discretion of the company.`,
    present: ["EMP_FNF_DELAY"]
  },

  termsBase: {
    text: `TERMS AND CONDITIONS
1. Service. The subscription provides access to the platform for users with an account.
2. Price. The monthly subscription fee is INR 499. The price is fixed for the term.
3. Cancellation. You may cancel at any time in one click in the app. Cancellation is free.
4. Refund. A refund is issued within 15 days of cancellation.
5. Privacy. The privacy policy is linked on the website.
6. Law. These terms are governed by the laws of the state. The entire agreement supersedes prior terms. Changes require written notice.`,
    absent: ["TERMS_NO_CANCELLATION", "TERMS_NO_REFUND_TIMELINE", "TERMS_PRIVACY_LINK_MISSING"]
  },
  termsMinimal: {
    text: `TERMS OF SERVICE
1. Service. The subscription service gives the user access to the platform.
2. Payment. The monthly fee is INR 299.`,
    missing: [
      "TERMS_NO_CANCELLATION",
      "TERMS_NO_REFUND_TIMELINE",
      "TERMS_PRIVACY_LINK_MISSING",
      "COMMON_NO_GOVERNING_LAW",
      "COMMON_ENTIRE_AGREEMENT",
      "COMMON_NO_AMENDMENT_WRITING"
    ]
  },
  tAutoRenew: {
    text: `7. Renewal. The subscription will automatically renew unless cancelled seven days before the term ends.`,
    present: ["TERMS_AUTO_RENEW"]
  },
  tAutoRenewFair: {
    text: `7. Renewal. The plan renews only after you confirm in writing.`,
    absent: ["TERMS_AUTO_RENEW"]
  },
  tTrial: {
    text: `8. Trial. The free trial will automatically convert to a paid subscription at the end of the trial.`,
    present: ["TERMS_TRIAL_TO_PAID"]
  },
  tTrialFair: {
    text: `8. Trial. The trial ends without any charge and you must opt in to start the plan.`,
    absent: ["TERMS_TRIAL_TO_PAID"]
  },
  tCancelFriction: {
    text: `9. Cancellation. You must call customer care to cancel your subscription.`,
    present: ["TERMS_CANCEL_FRICTION"]
  },
  tNonRefundable: {
    text: `10. Fees. All fees are non-refundable.`,
    present: ["TERMS_NON_REFUNDABLE"]
  },
  tUnilateralPrice: {
    text: `11. Charges. We may change the subscription fee at any time without notice.`,
    present: ["TERMS_UNILATERAL_PRICE"]
  },
  tUnilateralTerms: {
    text: `12. Updates. We may modify these terms at any time.`,
    present: ["TERMS_UNILATERAL_TERMS"]
  },
  tData: {
    text: `13. Data. We share your personal data with third party partners for advertising.`,
    present: ["TERMS_DATA_SHARING"]
  },
  tDataFair: {
    text: `13. Data. We collect data only with your prior explicit consent and provide an opt out in the app.`,
    absent: ["TERMS_DATA_SHARING"]
  },
  tArbitration: {
    text: `14. Disputes. All disputes are resolved by binding arbitration.`,
    present: ["TERMS_ARBITRATION"]
  },
  tArbitrationFair: {
    text: `14. Disputes. Arbitration is optional and voluntary for both parties.`,
    absent: ["TERMS_ARBITRATION"]
  },
  tClassWaiver: {
    text: `15. Claims. You waive the right to a class action.`,
    present: ["TERMS_CLASS_WAIVER"]
  },
  tLiability: {
    text: `16. Liability. Our total liability shall not exceed the fees paid by you.`,
    present: ["TERMS_LIABILITY_CAP"]
  },
  tTermination: {
    text: `17. Suspension. We may suspend your account at any time without notice.`,
    present: ["TERMS_TERMINATION_NO_NOTICE"]
  },

  loanBase: {
    text: `LOAN AGREEMENT
1. Loan. The Borrower receives a loan of INR 500,000 from the Lender. The interest rate is fixed at 9%.
2. Repayment. The repayment schedule lists 36 equal EMIs. A copy is attached to this agreement.
3. Prepayment. The borrower may prepay the loan without any foreclosure charge.
4. Charges. Processing fees of INR 2,000 are disclosed in the sanction letter.
5. Redressal. The lender has a grievance process and ombudsman details for the borrower.
6. Law. This loan is governed by the laws of the state. The entire agreement supersedes prior agreements. Amendments must be in writing.`,
    absent: ["LOAN_NO_REPAYMENT_SCHEDULE", "LOAN_NO_PREPAYMENT_RIGHT", "LOAN_NO_GRIEVANCE"]
  },
  loanMinimal: {
    text: `LOAN AGREEMENT
1. Loan. The borrower owes the lender INR 200,000 at 10% interest.
2. EMI. The EMI is INR 9,000 each month.`,
    missing: [
      "LOAN_NO_REPAYMENT_SCHEDULE",
      "LOAN_NO_PREPAYMENT_RIGHT",
      "LOAN_NO_GRIEVANCE",
      "COMMON_NO_GOVERNING_LAW",
      "COMMON_ENTIRE_AGREEMENT",
      "COMMON_NO_AMENDMENT_WRITING"
    ]
  },
  lPrepay: {
    text: `7. Foreclosure. A pre-closure charge of 5% of the outstanding principal applies.`,
    present: ["LOAN_PREPAYMENT_FEE_HIGH"]
  },
  lPrepayFair: {
    text: `7. Foreclosure. There is no prepayment charge on this loan.`,
    absent: ["LOAN_PREPAYMENT_FEE_HIGH"]
  },
  lProcessing: {
    text: `8. Fees. Processing charges are as applicable as per the lender's policy.`,
    present: ["LOAN_PROCESSING_FEE_VAGUE"]
  },
  lInterest: {
    text: `9. Interest. The interest rate may be revised by the lender at its discretion without notice.`,
    present: ["LOAN_INTEREST_CHANGE"]
  },
  lInterestFair: {
    text: `9. Interest. The rate is fixed for the loan term.`,
    absent: ["LOAN_INTEREST_CHANGE"]
  },
  lCollateral: {
    text: `10. Security. All assets of the borrower are held as collateral for the loan.`,
    present: ["LOAN_COLLATERAL_SWEEP"]
  },
  lCollateralFair: {
    text: `10. Security. The specific purchased vehicle is the only collateral.`,
    absent: ["LOAN_COLLATERAL_SWEEP"]
  },
  lAcceleration: {
    text: `11. Default. On default, the entire loan amount shall become due immediately.`,
    present: ["LOAN_DEFAULT_ACCELERATION"]
  },
  lAccelerationFair: {
    text: `11. Default. After 30 days notice and a cure period the lender may recall the loan.`,
    absent: ["LOAN_DEFAULT_ACCELERATION"]
  },
  lData: {
    text: `12. Reporting. The lender may report borrower data to credit bureaus.`,
    present: ["LOAN_DATA_SHARING"]
  },
  lArbitration: {
    text: `13. Disputes. All disputes are subject to mandatory arbitration.`,
    present: ["LOAN_ARBITRATION"]
  }
};

const DOCS = {
  rental: {
    base: "rentalBase",
    minimal: "rentalMinimal",
    risks: [
      "rDepositHigh", "rDeduction", "rLock", "rNoticeAsym", "rEscalation", "rEntry",
      "rMaintenance", "rPainting", "rSublet", "rUtilities", "rStamp", "rRegistration", "rPolice", "rEvict"
    ],
    fairs: [
      "rDepositFair", "rDeductionFair", "rLockFair", "rNoticeFair", "rEscalationFair",
      "rEntryFair", "rMaintenanceFair", "rPaintingFair", "rSubletFair", "rUtilitiesFair"
    ]
  },
  employment: {
    base: "employmentBase",
    minimal: "employmentMinimal",
    risks: [
      "eNoticeServe", "eNoticeLong", "eBond", "eNoncompete", "eNonsolicit", "eVariable",
      "eProbation", "eSalaryWithhold", "ePolicy", "eIp", "eRelocation", "eDocuments", "eFnf"
    ],
    fairs: ["eNoticeFair", "eBondFair", "eNoncompeteFair", "eVariableFair"]
  },
  terms: {
    base: "termsBase",
    minimal: "termsMinimal",
    risks: [
      "tAutoRenew", "tTrial", "tCancelFriction", "tNonRefundable", "tUnilateralPrice",
      "tUnilateralTerms", "tData", "tArbitration", "tClassWaiver", "tLiability", "tTermination"
    ],
    fairs: ["tAutoRenewFair", "tTrialFair", "tDataFair", "tArbitrationFair"]
  },
  loan: {
    base: "loanBase",
    minimal: "loanMinimal",
    risks: ["lPrepay", "lProcessing", "lInterest", "lCollateral", "lAcceleration", "lData", "lArbitration"],
    fairs: ["lPrepayFair", "lInterestFair", "lCollateralFair", "lAccelerationFair"]
  }
};

const COMBINATIONS = [
  [0], [1], [2], [3], [4], [5], [6], [0, 1], [2, 3], [4, 5], [1, 4, 7], [0, 2, 5, 8]
];

function unique(values) {
  return [...new Set(values)];
}

// Keep a numbered heading on its own line so the segmenter treats each
// single-paragraph clause as a separate block instead of merging it into
// the clause above it.
function expandBlock(text) {
  const match = /^(\d+)\.\s+([A-Za-z][^.]{0,40})\.\s+(.+)$/.exec(text);
  return match ? `${match[1]}. ${match[2]}\n${match[3]}` : text;
}

function buildFixture(docType, filename, category, names) {
  const blocks = names.map((name) => BLOCKS[name]);
  return {
    id: filename,
    docType,
    category,
    title: `${docType} / ${category} / ${filename}`,
    text: blocks.map((block) => expandBlock(block.text)).join("\n\n"),
    expectedPresent: unique(blocks.flatMap((block) => block.present ?? [])),
    expectedMissing: unique(blocks.flatMap((block) => block.missing ?? [])),
    expectedAbsent: unique(blocks.flatMap((block) => block.absent ?? []))
  };
}

const fixtures = [];
for (const [docType, config] of Object.entries(DOCS)) {
  fixtures.push(buildFixture(docType, `${docType}-safe`, "false-positive", [config.base, ...config.fairs]));
  fixtures.push(buildFixture(docType, `${docType}-minimal`, "missing-protections", [config.minimal]));

  COMBINATIONS.forEach((combo, index) => {
    const names = unique(combo.map((offset) => config.risks[offset % config.risks.length]));
    fixtures.push(
      buildFixture(docType, `${docType}-${String(index + 1).padStart(2, "0")}`, "risk", [config.base, ...names])
    );
  });
}

const output = {
  generatedBy: "scripts/generate-fixtures.mjs",
  warning: "All documents are synthetic. No real agreement, client data, or legal advice is included.",
  count: fixtures.length,
  fixtures
};

mkdirSync(path.join(root, "fixtures"), { recursive: true });
writeFileSync(path.join(root, "fixtures", "documents.json"), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${fixtures.length} synthetic fixtures.`);
