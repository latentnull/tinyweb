function getDatabaseErrorResponse(err) {
    if (err?.code === "P2021" || err?.code === "P2022") {
        return {
            status: 503,
            message: "Database schema is out of date. Run `npx prisma db push` for the configured database."
        };
    }

    if (err?.code === "P1001" || err?.code === "P1002") {
        return {
            status: 503,
            message: "The database is temporarily unavailable."
        };
    }

    return null;
}

module.exports = getDatabaseErrorResponse;
