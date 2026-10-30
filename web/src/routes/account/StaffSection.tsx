import { useMutation, useQuery } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { Icon } from '../../components/Icon'
import { Badge, Button, FormError, Input, Loading, SectionHeading, Select, Sheet } from '../../components/ui'
import { graphql } from '../../gql'
import type { Role } from '../../gql/graphql'
import { roleLabel, useMe } from '../../lib/auth'

const StaffDocument = graphql(`
  query Staff {
    users {
      id
      name
      emailAddress
      role
      active
      mustChangePassword
      manageable
    }
  }
`)

const CreateUserMutation = graphql(`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      user {
        id
      }
      errors {
        field
        message
      }
    }
  }
`)

const UpdateUserMutation = graphql(`
  mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      user {
        id
        role
        active
      }
      errors {
        field
        message
      }
    }
  }
`)

/** Head bartender and up: staff list, add staff, change roles, deactivate. Only people below you can be changed. */
export function StaffSection() {
  const { me } = useMe()
  const { data, loading } = useQuery(StaffDocument)
  const [updateUser] = useMutation(UpdateUserMutation)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const assignable = me?.assignableRoles ?? []

  const update = async (id: string, input: { active?: boolean; role?: Role }) => {
    setError(null)
    const result = (await updateUser({ variables: { id, input } })).data?.updateUser
    if (result?.errors.length) setError(result.errors[0].message)
  }
  const setActive = (id: string, name: string, active: boolean) => {
    if (!active && !window.confirm(`Deactivate ${name}? They're signed out everywhere and can't sign in.`)) return
    void update(id, { active })
  }

  return (
    <section className="mt-12" aria-labelledby="staff-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading id="staff-heading" className="mb-0">
          Staff
        </SectionHeading>
        <Button size="sm" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} /> Add staff
        </Button>
      </div>
      <FormError>{error}</FormError>
      {loading && !data ? (
        <Loading />
      ) : (
        <ul className="overflow-hidden rounded-[14px] border border-line bg-surface">
          {data?.users.map((user) => (
            <li key={user.id} className="flex min-h-[72px] flex-col gap-2 border-t border-line px-5 py-3 first:border-t-0 sm:flex-row sm:items-center sm:gap-3">
              <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                <p className="font-bold">
                  {user.name}
                  {user.id === me?.id && <span className="font-normal text-muted"> (you)</span>}
                </p>
                <p className="truncate text-sm text-muted">{user.emailAddress}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {user.manageable ? (
                  <select
                    aria-label={`${user.name}'s role`}
                    value={user.role}
                    onChange={(e) => void update(user.id, { role: e.target.value as Role })}
                    className="min-h-11 rounded-[10px] border border-line bg-bg px-3 text-sm"
                  >
                    {assignable.map((role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Badge>{roleLabel(user.role)}</Badge>
                )}
                {!user.active && <Badge tone="warn">Deactivated</Badge>}
                {user.active && user.mustChangePassword && <Badge>Temp password</Badge>}
                {user.manageable && (
                  <Button variant="ghost" size="sm" onClick={() => setActive(user.id, user.name, !user.active)}>
                    {user.active ? 'Deactivate' : 'Reactivate'}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add staff">
        {adding && <AddStaffForm roles={assignable} onDone={() => setAdding(false)} />}
      </Sheet>
    </section>
  )
}

function AddStaffForm({ roles, onDone }: { roles: Role[]; onDone: () => void }) {
  const [createUser, { loading }] = useMutation(CreateUserMutation, { refetchQueries: ['Staff'] })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      const result = (
        await createUser({
          variables: {
            input: {
              name: String(form.get('name')),
              emailAddress: String(form.get('email')),
              password: String(form.get('password')),
              role: form.get('role') as Role,
            },
          },
        })
      ).data?.createUser
      if (result?.user) onDone()
      else setErrors(Object.fromEntries((result?.errors ?? []).map((e) => [e.field ?? 'form', e.message])))
    } catch {
      setErrors({ form: "Couldn't reach the server. Try again." })
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormError>{errors.form}</FormError>
      <Input label="Name" name="name" required error={errors.name} />
      <Input label="Email" name="email" type="email" autoComplete="off" required error={errors.emailAddress} />
      <Input
        label="Temporary password"
        name="password"
        type="text"
        autoComplete="off"
        minLength={8}
        required
        hint="Share it with them in person. They'll set their own on first sign-in."
        error={errors.password}
      />
      <Select label="Role" name="role" defaultValue="BARTENDER">
        {roles.map((role) => (
          <option key={role} value={role}>
            {roleLabel(role)}
          </option>
        ))}
      </Select>
      <Button type="submit" disabled={loading}>
        {loading ? 'Adding…' : 'Add staff'}
      </Button>
    </form>
  )
}
