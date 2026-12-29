import { redirect } from 'next/navigation';

/** Old address of the editor. New designs start with the tank's measurements. */
export default function NewEditorPage() {
  redirect('/create');
}
