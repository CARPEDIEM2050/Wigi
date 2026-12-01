import Foundation

/// A curated shortlist of SF Symbol names usable as habit glyphs.
/// Filled marks, same visual weight as the original Kadō set — no
/// emoji, no outlined thin strokes. Stored names that fall off the
/// list still render.
public enum HabitIcon {
    /// Fallback symbol for habits that haven't picked an icon (e.g. V1
    /// habits migrated to V2 without user interaction).
    public static let `default`: String = "circle"

    public static let curated: [String] = unique(
        movement + mind + food + learn + health + daily + work
    )

    private static func unique(_ items: [String]) -> [String] {
        var seen = Set<String>()
        return items.filter { seen.insert($0).inserted }
    }

    private static let movement: [String] = [
        "figure.walk",
        "figure.run",
        "figure.hiking",
        "figure.climbing",
        "figure.cooldown",
        "figure.strengthtraining.traditional",
        "figure.highintensity.intervaltraining",
        "figure.elliptical",
        "figure.stair.stepper",
        "figure.pool.swim",
        "figure.surfing",
        "figure.skiing.downhill",
        "figure.snowboarding",
        "figure.outdoor.cycle",
        "figure.indoor.cycle",
        "figure.yoga",
        "figure.pilates",
        "figure.mind.and.body",
        "figure.dance",
        "figure.martial.arts",
        "figure.boxing",
        "figure.tennis",
        "figure.soccer",
        "figure.basketball",
        "figure.golf",
        "bicycle",
        "dumbbell.fill",
        "sportscourt.fill",
        "soccerball",
        "basketball.fill",
        "tennis.racket",
        "baseball.fill",
        "football.fill",
        "volleyball.fill",
        "trophy.fill",
        "medal.fill",
        "flag.checkered",
        "stopwatch.fill",
        "skateboard",
    ]

    private static let mind: [String] = [
        "leaf.fill",
        "tree.fill",
        "mountain.2.fill",
        "water.waves",
        "wind",
        "snowflake",
        "cloud.rain.fill",
        "moon.stars.fill",
        "moon.fill",
        "bed.double.fill",
        "brain.head.profile",
        "brain.fill",
        "eye.fill",
        "ear.fill",
        "pawprint.fill",
        "bird.fill",
        "hare.fill",
        "tortoise.fill",
        "fish.fill",
        "cat.fill",
        "dog.fill",
    ]

    private static let food: [String] = [
        "drop.fill",
        "waterbottle.fill",
        "cup.and.saucer.fill",
        "mug.fill",
        "wineglass.fill",
        "fork.knife",
        "carrot.fill",
        "birthday.cake.fill",
        "takeoutbag.and.cup.and.straw.fill",
        "frying.pan.fill",
        "refrigerator.fill",
    ]

    private static let learn: [String] = [
        "book.fill",
        "book.closed.fill",
        "newspaper.fill",
        "graduationcap.fill",
        "pencil",
        "lightbulb.fill",
        "puzzlepiece.fill",
        "music.note",
        "headphones",
        "mic.fill",
        "pianokeys",
        "guitars.fill",
        "theatermasks.fill",
        "paintbrush.fill",
        "paintpalette.fill",
        "camera.fill",
        "photo.fill",
        "video.fill",
        "film.fill",
        "tv.fill",
        "gamecontroller.fill",
        "ticket.fill",
    ]

    private static let health: [String] = [
        "heart.fill",
        "pills.fill",
        "cross.case.fill",
        "stethoscope",
        "lungs.fill",
        "bandage.fill",
        "syringe.fill",
        "cross.fill",
        "shower.fill",
        "bathtub.fill",
        "comb.fill",
        "scissors",
        "hand.raised.fill",
        "hands.clap.fill",
        "hand.thumbsup.fill",
    ]

    private static let daily: [String] = [
        "sun.max.fill",
        "sunrise.fill",
        "sunset.fill",
        "cloud.sun.fill",
        "moon.haze.fill",
        "umbrella.fill",
        "flame.fill",
        "bolt.fill",
        "sparkles",
        "star.fill",
        "checkmark.circle.fill",
        "target",
        "alarm.fill",
        "clock.fill",
        "calendar",
        "hourglass",
        "bell.fill",
        "timer",
    ]

    private static let work: [String] = [
        "laptopcomputer",
        "desktopcomputer",
        "iphone",
        "phone.fill",
        "house.fill",
        "sofa.fill",
        "lamp.desk.fill",
        "washer.fill",
        "briefcase.fill",
        "building.2.fill",
        "envelope.fill",
        "paperplane.fill",
        "folder.fill",
        "doc.fill",
        "list.bullet",
        "checklist",
        "hammer.fill",
        "wrench.adjustable.fill",
        "cart.fill",
        "bag.fill",
        "creditcard.fill",
        "gift.fill",
        "shippingbox.fill",
        "key.fill",
        "lock.fill",
        "wifi",
        "message.fill",
        "bubble.left.and.bubble.right.fill",
        "person.fill",
        "person.2.fill",
        "figure.and.child.holdinghands",
        "figure.2.and.child.holdinghands",
    ]
}
