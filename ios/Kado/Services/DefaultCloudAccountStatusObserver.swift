import CloudKit
import CoreData
import Foundation
import Observation
import KadoCore

/// Thin protocol around `CKContainer.accountStatus()` so the observer
/// can be unit-tested without hitting CloudKit.
protocol CKAccountStatusProviding: Sendable {
    func accountStatus() async throws -> CKAccountStatus
}

/// Sideload builds have no iCloud entitlement. Instantiating
/// `CKContainer` without one traps at launch, so this provider never
/// talks to CloudKit.
nonisolated final class DefaultCKAccountStatusProvider: CKAccountStatusProviding {
    func accountStatus() async throws -> CKAccountStatus {
        .noAccount
    }
}

/// Production observer. Queries the injected provider and re-queries
/// on `.CKAccountChanged`. Errors collapse to `.couldNotDetermine`.
@MainActor
@Observable
final class DefaultCloudAccountStatusObserver: CloudAccountStatusObserving {
    private(set) var status: CloudAccountStatus = .couldNotDetermine
    private(set) var syncHealth: CloudSyncHealth = .unknown

    @ObservationIgnored private let provider: any CKAccountStatusProviding
    @ObservationIgnored private var observerTask: Task<Void, Never>?
    @ObservationIgnored private var syncEventTask: Task<Void, Never>?

    init(provider: any CKAccountStatusProviding = DefaultCKAccountStatusProvider()) {
        self.provider = provider
        self.observerTask = Task { [weak self] in
            for await _ in NotificationCenter.default.notifications(named: .CKAccountChanged) {
                guard let self else { break }
                await self.refresh()
            }
        }
        self.syncEventTask = Task { [weak self] in
            let eventNotifications = NotificationCenter.default.notifications(
                named: NSPersistentCloudKitContainer.eventChangedNotification
            )
            for await notification in eventNotifications {
                guard let self else { break }
                guard
                    let event = notification.userInfo?[
                        NSPersistentCloudKitContainer.eventNotificationUserInfoKey
                    ] as? NSPersistentCloudKitContainer.Event,
                    event.endDate != nil
                else { continue }
                self.syncHealth = CloudSyncEventAssessor.health(
                    after: self.syncHealth,
                    succeeded: event.succeeded,
                    error: event.error
                )
            }
        }
    }

    deinit {
        observerTask?.cancel()
        syncEventTask?.cancel()
    }

    func refresh() async {
        do {
            let ckStatus = try await provider.accountStatus()
            self.status = Self.map(ckStatus)
        } catch {
            self.status = .couldNotDetermine
        }
    }

    static func map(_ ckStatus: CKAccountStatus) -> CloudAccountStatus {
        switch ckStatus {
        case .available: return .available
        case .noAccount: return .noAccount
        case .restricted: return .restricted
        case .couldNotDetermine: return .couldNotDetermine
        case .temporarilyUnavailable: return .temporarilyUnavailable
        @unknown default: return .couldNotDetermine
        }
    }
}
