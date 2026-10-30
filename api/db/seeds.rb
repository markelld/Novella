# Re-run any time: `bin/rails db:seed`. See lib/menu_seed.rb for what it keeps.
MenuSeed.load

if Rails.env.development?
  User.where(email_address: "manager@novela.test").update_all(active: false) # pre-roles dev login; keeps its counts
  dev_logins = {
    "admin@novela.test" => { name: "Dev Admin", role: "admin" },
    "owner@novela.test" => { name: "Dev Owner", role: "owner" },
    "director@novela.test" => { name: "Dev Director", role: "beverage_director" },
    "head@novela.test" => { name: "Dev Head Bartender", role: "head_bartender" },
    "bartender@novela.test" => { name: "Dev Bartender", role: "bartender" }
  }
  dev_logins.each do |email, attrs|
    User.find_or_create_by!(email_address: email) do |user|
      user.assign_attributes(attrs.merge(password: "novela-dev"))
    end
  end
  puts "Dev logins: #{dev_logins.keys.join(', ')} (password: novela-dev)"
end
