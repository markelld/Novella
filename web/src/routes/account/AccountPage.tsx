import { Icon } from '../../components/Icon'
import { ThemePicker } from '../../components/ThemeToggle'
import { Badge, Button, Card, Eyebrow, PageTitle, SectionHeading } from '../../components/ui'
import { roleLabel, useMe, useSignOut } from '../../lib/auth'
import { ChangePasswordForm } from './ChangePasswordForm'
import { StaffSection } from './StaffSection'

export default function AccountPage() {
  const { me, isManager } = useMe()
  const [signOut, signingOut] = useSignOut()
  if (!me) return null

  return (
    <>
      <PageTitle eyebrow="Account">{me.name}</PageTitle>

      <div className="grid gap-6 nav:grid-cols-2">
        <Card className="flex flex-col gap-5">
          <div>
            <Eyebrow className="mb-1">Signed in as</Eyebrow>
            <p className="font-bold">{me.emailAddress}</p>
            <Badge className="mt-2">{roleLabel(me.role)}</Badge>
          </div>
          <div>
            <Eyebrow className="mb-2">Theme</Eyebrow>
            <ThemePicker />
          </div>
          <Button variant="secondary" onClick={signOut} disabled={signingOut} className="self-start">
            <Icon name="logOut" size={18} /> Sign out
          </Button>
        </Card>

        <Card>
          <SectionHeading>Change password</SectionHeading>
          <ChangePasswordForm />
        </Card>
      </div>

      {isManager && <StaffSection />}
    </>
  )
}
