-- AlterTable
ALTER TABLE `users` DROP COLUMN `avatar_id`,
    DROP COLUMN `profile_url`,
    ADD COLUMN `avatar_file_id` VARCHAR(191) NULL;

-- DropTable
DROP TABLE IF EXISTS `avatars`;

-- CreateTable
CREATE TABLE `files` (
    `id` VARCHAR(191) NOT NULL,
    `original_name` VARCHAR(191) NOT NULL,
    `storage_provider` ENUM('LOCAL', 'HOSTINGER', 'S3', 'CLOUDINARY') NOT NULL DEFAULT 'LOCAL',
    `storage_path` VARCHAR(191) NOT NULL,
    `mime_type` VARCHAR(191) NOT NULL,
    `extension` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL DEFAULT 0,
    `visibility` ENUM('PUBLIC', 'PRIVATE') NOT NULL DEFAULT 'PUBLIC',
    `checksum` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'UPLOADED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `file_attachments` (
    `id` VARCHAR(191) NOT NULL,
    `file_id` VARCHAR(191) NOT NULL,
    `entity_type` VARCHAR(191) NOT NULL,
    `entity_id` INTEGER NOT NULL,
    `collection` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `file_attachments_file_id_idx`(`file_id`),
    INDEX `file_attachments_entity_type_entity_id_idx`(`entity_type`, `entity_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `participants` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `room_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `role` ENUM('HOST', 'PARTICIPANT') NOT NULL DEFAULT 'PARTICIPANT',
    `status` ENUM('PENDING', 'ACTIVE', 'LEFT', 'REJECTED', 'REMOVED') NOT NULL DEFAULT 'PENDING',
    `joined_at` DATETIME(3) NULL,
    `left_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `participants_room_id_idx`(`room_id`),
    INDEX `participants_user_id_idx`(`user_id`),
    UNIQUE INDEX `participants_room_id_user_id_key`(`room_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transcripts` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` INTEGER NOT NULL,
    `participant_id` INTEGER NOT NULL,
    `sequence` INTEGER NOT NULL,
    `start_ms` INTEGER NOT NULL,
    `end_ms` INTEGER NOT NULL,
    `text` TEXT NOT NULL,
    `language` VARCHAR(191) NULL,
    `confidence` DECIMAL(5, 4) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `transcripts_room_id_idx`(`room_id`),
    INDEX `transcripts_participant_id_idx`(`participant_id`),
    INDEX `transcripts_room_id_sequence_idx`(`room_id`, `sequence`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `participant_features` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` INTEGER NOT NULL,
    `participant_id` INTEGER NOT NULL,
    `total_words` INTEGER NOT NULL DEFAULT 0,
    `speaking_time` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `turn_count` INTEGER NOT NULL DEFAULT 0,
    `average_turn_duration` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `average_pause` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `longest_pause` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `filler_count` INTEGER NOT NULL DEFAULT 0,
    `grammar_errors` INTEGER NOT NULL DEFAULT 0,
    `vocabulary_richness` DECIMAL(5, 4) NOT NULL DEFAULT 0,
    `question_count` INTEGER NOT NULL DEFAULT 0,
    `agreement_count` INTEGER NOT NULL DEFAULT 0,
    `disagreement_count` INTEGER NOT NULL DEFAULT 0,
    `interruption_count` INTEGER NOT NULL DEFAULT 0,
    `response_latency` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `relevance_score` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `clarity_score` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `participation_score` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `leadership_score` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `participant_features_room_id_idx`(`room_id`),
    INDEX `participant_features_participant_id_idx`(`participant_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `participant_results` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` INTEGER NOT NULL,
    `participant_id` INTEGER NOT NULL,
    `final_score` DECIMAL(5, 2) NOT NULL,
    `behavior` ENUM('LEADER', 'BALANCED', 'DOMINANT', 'PASSIVE') NOT NULL,
    `strengths` JSON NOT NULL,
    `improvements` JSON NOT NULL,
    `feedback` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `participant_results_room_id_idx`(`room_id`),
    INDEX `participant_results_participant_id_idx`(`participant_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meeting_reports` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` INTEGER NOT NULL,
    `summary` TEXT NOT NULL,
    `key_points` JSON NOT NULL,
    `transcript` LONGTEXT NOT NULL,
    `generated_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `meeting_reports_room_id_idx`(`room_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `rooms_code_key` ON `rooms`(`code`);

-- CreateIndex
CREATE INDEX `users_avatar_file_id_idx` ON `users`(`avatar_file_id`);

-- AddForeignKey
ALTER TABLE `file_attachments` ADD CONSTRAINT `file_attachments_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `files`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_avatar_file_id_fkey` FOREIGN KEY (`avatar_file_id`) REFERENCES `files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rooms` ADD CONSTRAINT `rooms_host_id_fkey` FOREIGN KEY (`host_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `participants` ADD CONSTRAINT `participants_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `participants` ADD CONSTRAINT `participants_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transcripts` ADD CONSTRAINT `transcripts_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transcripts` ADD CONSTRAINT `transcripts_participant_id_fkey` FOREIGN KEY (`participant_id`) REFERENCES `participants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `participant_features` ADD CONSTRAINT `participant_features_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `participant_features` ADD CONSTRAINT `participant_features_participant_id_fkey` FOREIGN KEY (`participant_id`) REFERENCES `participants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `participant_results` ADD CONSTRAINT `participant_results_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `participant_results` ADD CONSTRAINT `participant_results_participant_id_fkey` FOREIGN KEY (`participant_id`) REFERENCES `participants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meeting_reports` ADD CONSTRAINT `meeting_reports_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
