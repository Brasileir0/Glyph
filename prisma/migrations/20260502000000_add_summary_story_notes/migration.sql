-- AlterTable Campaign: adiciona summary (descrição curta) e story (história da campanha)
ALTER TABLE "Campaign" ADD COLUMN "summary" TEXT;
ALTER TABLE "Campaign" ADD COLUMN "story" TEXT;

-- CreateTable CampaignNote: bloco de anotações pessoais por usuário × campanha
CREATE TABLE "CampaignNote" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,

    CONSTRAINT "CampaignNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CampaignNote_campaignId_userId_key" ON "CampaignNote"("campaignId", "userId");

-- AddForeignKey
ALTER TABLE "CampaignNote" ADD CONSTRAINT "CampaignNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignNote" ADD CONSTRAINT "CampaignNote_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable Campaign: adiciona creatorId
ALTER TABLE "Campaign" ADD COLUMN "creatorId" TEXT;
