import { Screen, Heading, PrimaryButton } from "../components/ui.tsx";
export function NotFound() {
  return (
    <Screen>
      <div className="pt-16">
        <Heading as="h1">This page isn't in your plan</Heading>
        <p className="mt-3 text-muted">It may be from an older plan.</p>
        <PrimaryButton className="mt-8" to="/">Go to today</PrimaryButton>
      </div>
    </Screen>
  );
}
