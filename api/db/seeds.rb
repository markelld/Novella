# Re-run any time: `bin/rails db:seed`. See lib/menu_seed.rb for what it keeps.
MenuSeed.load

if Rails.env.development?
  {
    "manager@novela.test" => { name: "Dev Manager", role: "manager" },
    "bartender@novela.test" => { name: "Dev Bartender", role: "bartender" }
  }.each do |email, attrs|
    User.find_or_create_by!(email_address: email) do |user|
      user.assign_attributes(attrs.merge(password: "novela-dev"))
    end
  end
  puts "Dev logins: manager@novela.test / bartender@novela.test (password: novela-dev)"
end
