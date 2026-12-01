// All readers see the author's day, including around midnight in India.
export function journalDate(now = new Date()): string {
 const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
 const part = (type: string) => parts.find(p => p.type === type)!.value;
 return `${part('year')}-${part('month')}-${part('day')}`;
}
export function calendarState(date: string, today: string, published: boolean) {
 return { future: date > today, today: date === today, locked: date > today || (date < today && !published) };
}
