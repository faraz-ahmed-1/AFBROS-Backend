const PDFDocument = require("pdfkit");

const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-PK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

const formatDate = (dateValue) => {
    if (!dateValue) return "N/A";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) {
        return String(dateValue);
    }
    return parsed.toLocaleDateString("en-PK", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
};

const generateDonationReceipt = (donation) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 50
            });

            const chunks = [];
            doc.on("data", (chunk) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", (err) => reject(err));

            const receiptNumber = donation.id
                ? `AFB-${String(donation.id).padStart(6, "0")}`
                : `AFB-${Date.now()}`;

            const issuedDate = formatDate(new Date());
            const transactionDate = formatDate(
                donation.donation_date || donation.transaction_date
            );

            // ==================================================
            // HEADER BANNER
            // ==================================================
            doc.rect(0, 0, doc.page.width, 120).fill("#146c43");

            doc.fillColor("#ffffff")
                .font("Helvetica-Bold")
                .fontSize(26)
                .text("AFBROS", 50, 38);

            doc.font("Helvetica")
                .fontSize(10)
                .fillColor("#d1e7dd")
                .text(
                    "Transparent Donation & Expense Management",
                    50,
                    70
                );

            doc.fillColor("#ffffff")
                .font("Helvetica-Bold")
                .fontSize(14)
                .text("OFFICIAL DONATION RECEIPT", 300, 42, {
                    align: "right",
                    width: 245
                });

            doc.font("Helvetica")
                .fontSize(10)
                .fillColor("#d1e7dd")
                .text(`Receipt #: ${receiptNumber}`, 300, 64, {
                    align: "right",
                    width: 245
                })
                .text(`Issued: ${issuedDate}`, 300, 80, {
                    align: "right",
                    width: 245
                });

            // ==================================================
            // VERIFIED BADGE & INTRO
            // ==================================================
            doc.fillColor("#146c43")
                .font("Helvetica-Bold")
                .fontSize(12)
                .text("STATUS: VERIFIED & APPROVED", 50, 145);

            doc.fillColor("#495057")
                .font("Helvetica")
                .fontSize(10.5)
                .text(
                    "Thank you for your generous contribution. This document serves as an official record of your verified donation to AFBROS.",
                    50,
                    168,
                    { width: 495, lineGap: 3 }
                );

            // ==================================================
            // DONOR & TRANSACTION DETAILS TABLE
            // ==================================================
            const startY = 220;
            const rowHeight = 34;

            const rows = [
                ["Receipt Number", receiptNumber],
                ["Donor Full Name", donation.full_name || "N/A"],
                ["Phone Number", donation.phone || "N/A"],
                ["Email Address", donation.email || "N/A"],
                ["Sender Account Title", donation.account_title || "N/A"],
                ["Transaction Reference", donation.trx_id || "Verified Manually"],
                ["Transaction Date", transactionDate],
                ["Donation Amount", `PKR ${formatAmount(donation.amount)}`]
            ];

            rows.forEach(([label, value], index) => {
                const y = startY + index * rowHeight;
                const isLast = index === rows.length - 1;

                // Row background
                doc.rect(50, y, 495, rowHeight).fill(
                    isLast ? "#e9f5ee" : index % 2 === 0 ? "#f8f9fa" : "#ffffff"
                );

                // Row border
                doc.rect(50, y, 495, rowHeight)
                    .strokeColor("#dee2e6")
                    .lineWidth(0.7)
                    .stroke();

                // Label
                doc.fillColor("#495057")
                    .font("Helvetica-Bold")
                    .fontSize(10.5)
                    .text(label, 65, y + 11, { width: 190 });

                // Value
                doc.fillColor(isLast ? "#146c43" : "#212529")
                    .font(isLast ? "Helvetica-Bold" : "Helvetica")
                    .fontSize(isLast ? 12 : 10.5)
                    .text(String(value), 260, y + (isLast ? 10 : 11), {
                        width: 270
                    });
            });

            // ==================================================
            // AUTHORIZATION & FOOTER
            // ==================================================
            const footerTop = startY + rows.length * rowHeight + 45;

            doc.moveTo(50, footerTop)
                .lineTo(545, footerTop)
                .strokeColor("#ced4da")
                .lineWidth(1)
                .stroke();

            doc.fillColor("#212529")
                .font("Helvetica-Bold")
                .fontSize(10)
                .text("Authorized Verification", 50, footerTop + 15);

            doc.fillColor("#6c757d")
                .font("Helvetica")
                .fontSize(9.5)
                .text(
                    "Approved digitally by AFBROS Finance Management System.\nNo physical signature is required for electronic verification.",
                    50,
                    footerTop + 32,
                    { lineGap: 3 }
                );

            doc.fillColor("#868e96")
                .fontSize(9)
                .text(
                    "AFBROS • Transparency • Accountability • Trust\nafbro.vercel.app | afbros@nexvertex.dev",
                    50,
                    740,
                    { align: "center", width: 495 }
                );

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
};

module.exports = generateDonationReceipt;
