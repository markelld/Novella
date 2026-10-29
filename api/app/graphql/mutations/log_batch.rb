module Mutations
  class LogBatch < BaseMutation
    description "Records that a batch was made: which size, how much, who and when."

    argument :build_id, ID
    argument :cocktails, Integer, required: false
    argument :multiplier, Float, required: false
    argument :note, String, required: false

    field :batch_log, Types::BatchLogType

    def resolve(build_id:, cocktails: nil, multiplier: nil, note: nil)
      build = Build.find(build_id)
      log = BatchLog.new(recipe: build.recipe, build: build, user: current_user, label: build.label || build.kind.titleize,
                         cocktails: cocktails, multiplier: multiplier, note: note.presence)
      log.save ? { batch_log: log, errors: [] } : { batch_log: nil, errors: user_errors(log) }
    end
  end
end
