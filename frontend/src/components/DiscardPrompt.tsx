import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from './ui/alert-dialog.js';
import { Button } from './ui/button.js';

export function DiscardPrompt({ keep, discard }: { keep: () => void; discard: () => void }) {
  return (
    <AlertDialog
      open
      onOpenChange={(next) => {
        if (!next) keep();
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
        <AlertDialogDescription>
          Your changes will be lost. This cannot be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">Keep editing</AlertDialogCancel>
          <Button variant="destructive" className="min-h-11" onClick={discard}>
            Discard changes
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
