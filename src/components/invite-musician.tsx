"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import { fieldClass } from "~/lib/field-styles";
import { ownedStudiosForInvitation } from "~/lib/invitations";
import { type Musician } from "~/lib/musicians";
import { useStudioStore } from "~/lib/studio-store";
import { isStudioOwnedBy, type Studio } from "~/lib/studios";

export function InviteMusician({ musician }: { musician: Musician }) {
  const { activeMusician, studios, invitations, inviteMusician } =
    useStudioStore();
  const [chosenStudio, setChosenStudio] = useState<Studio>();
  const [invitedStudioId, setInvitedStudioId] = useState<string>();
  const [error, setError] = useState<string>();

  if (!activeMusician) {
    return null;
  }

  const { pending, invitable } = ownedStudiosForInvitation(
    studios,
    invitations,
    {
      ownerId: activeMusician.id,
      recipientId: musician.id,
    },
  );
  const hasOwnedStudios = studios.some((studio) =>
    isStudioOwnedBy(studio, activeMusician.id),
  );

  if (invitable.length === 0 && pending.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 text-sm text-neutral-400">
        {hasOwnedStudios ? (
          <p>{musician.name} has already joined every studio you own.</p>
        ) : (
          <>
            <p>Create a studio before inviting {musician.name}.</p>
            <Link href="/studios" className={secondaryButtonClass}>
              Go to My Studios
            </Link>
          </>
        )}
      </div>
    );
  }

  const selectedStudio =
    chosenStudio && invitable.some((studio) => studio.id === chosenStudio.id)
      ? chosenStudio
      : invitable[0];
  const invitedStudio = pending.find((studio) => studio.id === invitedStudioId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedStudio) {
      return;
    }

    const result = inviteMusician({
      studioId: selectedStudio.id,
      recipientId: musician.id,
    });

    if (!result.ok) {
      setError(`An invitation is already pending for ${selectedStudio.title}.`);
      return;
    }

    setError(undefined);
    setInvitedStudioId(result.invitation.studioId);
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      {invitedStudio ? (
        <p role="status" className="text-neutral-300">
          Invitation sent to {musician.name} for {invitedStudio.title}.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      ) : null}

      {pending.map((studio) => (
        <p
          key={studio.id}
          className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-neutral-300"
        >
          Invitation pending for {studio.title}
        </p>
      ))}

      {invitable.length > 0 ? (
        <form
          aria-label={`Invite ${musician.name}`}
          onSubmit={handleSubmit}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`invite-studio-${musician.id}`}
              className="text-sm font-medium"
            >
              Studio
            </label>
            <select
              id={`invite-studio-${musician.id}`}
              name="studio"
              value={selectedStudio?.id ?? ""}
              onChange={(event) =>
                setChosenStudio(
                  invitable.find((studio) => studio.id === event.target.value),
                )
              }
              className={fieldClass}
            >
              {invitable.map((studio) => (
                <option key={studio.id} value={studio.id}>
                  {studio.title}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={primaryButtonClass}>
            Send invitation
          </button>
        </form>
      ) : null}
    </div>
  );
}
