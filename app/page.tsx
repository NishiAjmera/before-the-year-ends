import Journal from './journal';
import {journalDate} from './journal-date';
export const dynamic = 'force-dynamic';
export default function Page(){return <Journal initialDate={journalDate()}/>}
