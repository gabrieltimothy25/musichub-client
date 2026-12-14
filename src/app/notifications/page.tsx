"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { AppShell } from "~/components/app-shell";
import { ChooseMusician } from "~/components/musician-choices";
import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import { pendingInvitationsFor, type Invitation } from "~/lib/invitations";
import { getMusician } from "~/lib/musicians";
import { useStudioStore } from "~/lib/studio-store";
import { type Studio } from "~/lib/studios";

type ResponseConfirmation =
  { kind: "accepted"; studio: Studio } | { kind: "declined"; studio: Studio };

export default function NotificationsPage() {
  const {
    activeMusician,
    studios,
    invitations,
    acceptInvitation,
    declineInvitation,
  } = useStudioStore();
  const [confirmation, setConfirmation] = useState<ResponseConfirmation>();

  useEffect(() => {
    if (confirmation?.kind !== "declined") {
      return;
    }

    const timer = setTimeout(() => setConfirmation(undefined), 5000);

    return () => clearTimeout(timer);
  }, [confirmation]);

  if (!activeMusician) {
    return (
      <AppShell>
        <ChooseMusician
          message="Choose who is using MusicHub to see their invitations."
          href="/notifications"
        />
      </AppShell>
    );
  }

  const pending = pendingInvitationsFor(invitations, activeMusician.id).flatMap(
    (invitation) => {
      const studio = studios.find(
        (candidate) => candidate.id === invitation.studioId,
      );

      return studio ? [{ invitation, studio }] : [];
    },
  );

  function respond(
    invitation: Invitation,
    studio: Studio,
    response: "accept" | "decline",
  ) {
    const result =
      response === "accept"
        ? acceptInvitation(invitation.id)
        : declineInvitation(invitation.id);

    if (result.ok) {
      setConfirmation({
        kind: response === "accept" ? "accepted" : "declined",
        studio,
      });
    }
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-neutral-400">
            Invitations to join a studio.
          </p>
        </header>

        {confirmation ? (
          <div
            role="status"
            className="flex flex-wrap items-center gap-4 rounded-2xl border border-neutral-700 bg-neutral-900 p-4 text-sm"
          >
            <p>
              {confirmation.kind === "accepted"
                ? `You joined ${confirmation.studio.title}.`
                : `You declined the invitation to ${confirmation.studio.title}.`}
            </p>
            {confirmation.kind === "accepted" ? (
              <Link
                href={`/studios/${confirmation.studio.id}`}
                className={secondaryButtonClass}
              >
                Open {confirmation.studio.title}
              </Link>
            ) : null}
          </div>
        ) : null}

        {pending.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
            <p className="font-medium">No pending invitations.</p>
            <p className="mt-1 text-sm text-neutral-400">
              Invitations from studio owners appear here.
            </p>
          </div>
        ) : (
          <ul aria-label="Pending invitations" className="space-y-3">
            {pending.map(({ invitation, studio }) => {
              const owner = getMusician(studio.ownerId);

              return (
                <li
                  key={invitation.id}
                  aria-label={`Invitation to ${studio.title}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
                >
                  <p>
                    {owner?.name ?? "A musician"} invited you to{" "}
                    <span className="font-medium">{studio.title}</span>.
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => respond(invitation, studio, "accept")}
                      className={primaryButtonClass}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(invitation, studio, "decline")}
                      className={secondaryButtonClass}
                    >
                      Decline
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
