import { profileInput } from '@portfolio/shared';
import { useProfile, useSaveProfile } from '../api/queries';
import { EntityForm } from '../components/EntityForm';
import { Loading, Notice, PageHeader } from '../components/PageHeader';
import { toFormValues } from '../lib/form';
import { profileGroups } from '../resources';

const allFields = profileGroups.flatMap((group) => group.fields);

export function ProfilePage() {
  const profile = useProfile();
  const save = useSaveProfile();

  return (
    <>
      <PageHeader
        title="Profile"
        description="Your name, the hero copy, the about section and how people reach you."
      />
      {profile.isPending && <Loading />}
      {profile.isError && <Notice tone="danger">{profile.error.message}</Notice>}
      {profile.isSuccess && (
        <div className="card card--padded">
          {profile.data === null && (
            <Notice>No profile yet — fill this in and save to create it.</Notice>
          )}
          <EntityForm
            groups={profileGroups}
            schema={profileInput}
            initialValues={toFormValues(allFields, profile.data)}
            submitLabel="Save profile"
            successMessage="Saved — the API is serving the new profile."
            onSubmit={(data) => save.mutateAsync(data)}
          />
        </div>
      )}
    </>
  );
}
