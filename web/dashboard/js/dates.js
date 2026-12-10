/* PF dashboard: date helpers for the calendar.
   Loaded in order by index.html; shares global scope with the other js/ files. */
    function ymdKey(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${dd}`;
    }
    // ISO 8601 week number (used in Germany / UA / EU calendars).
    function getISOWeek(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = (d.getUTCDay() + 6) % 7; // Mon = 0
        d.setUTCDate(d.getUTCDate() - dayNum + 3); // Nearest Thursday
        const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
        const diff = (d - firstThursday) / 86400000;
        return 1 + Math.round(diff / 7);
    }
