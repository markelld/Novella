namespace :staff do
  desc "Create a staff account from the command line, e.g. the first admin: " \
       "bin/rails staff:create EMAIL=you@example.com NAME='Your Name' [ROLE=admin]"
  task create: :environment do
    email, name = ENV["EMAIL"], ENV["NAME"]
    abort "Usage: bin/rails staff:create EMAIL=you@example.com NAME='Your Name' [ROLE=admin]" if email.blank? || name.blank?

    role = ENV.fetch("ROLE", "admin")
    abort "ROLE must be one of: #{User::ROLES.join(', ')}" unless role.in?(User::ROLES)

    password = SecureRandom.alphanumeric(12)
    user = User.new(email_address: email, name: name, role: role, password: password, must_change_password: true)
    abort user.errors.full_messages.to_sentence unless user.save

    puts "Created #{user.name} (#{user.role.humanize.downcase}) — #{user.email_address}"
    puts "Temporary password: #{password}"
    puts "They'll choose their own on first sign-in."
  end
end
