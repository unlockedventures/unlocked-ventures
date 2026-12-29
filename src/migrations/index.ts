import * as rbac from './20261022_120000_rbac'
import * as videoTranscription from './20261022_190000_video_transcription'
import * as sourceSummary from './20261023_120000_source_summary'
import * as homeMenuSources from './20261023_140000_home_menu_sources'
import * as podcastAudioDuration from './20261028_120000_podcast_audio_duration'
import * as podcastAudioPreview from './20261028_150000_podcast_audio_preview'
import * as editableGeminiPrompts from './20261028_160000_editable_gemini_prompts'
import * as solutionSidebar from './20261203_130000_solution_sidebar'
import * as homeSections from './20261202_120000_home_sections'
import * as videos from './20261214_120000_videos'
import * as linkedinPosts from './20261221_120000_linkedin_posts'
import * as migration_20261009_120000_ensure_additive_schema from './20261009_120000_ensure_additive_schema'

export const migrations = [
  {
    up: migration_20261009_120000_ensure_additive_schema.up,
    down: migration_20261009_120000_ensure_additive_schema.down,
    name: '20261009_120000_ensure_additive_schema',
  },
  { up: rbac.up, down: rbac.down, name: '20261022_120000_rbac' },
  {
    up: videoTranscription.up,
    down: videoTranscription.down,
    name: '20261022_190000_video_transcription',
  },
  { up: sourceSummary.up, down: sourceSummary.down, name: '20261023_120000_source_summary' },
  { up: homeMenuSources.up, down: homeMenuSources.down, name: '20261023_140000_home_menu_sources' },
  {
    up: podcastAudioDuration.up,
    down: podcastAudioDuration.down,
    name: '20261028_120000_podcast_audio_duration',
  },
  {
    up: podcastAudioPreview.up,
    down: podcastAudioPreview.down,
    name: '20261028_150000_podcast_audio_preview',
  },
  {
    up: editableGeminiPrompts.up,
    down: editableGeminiPrompts.down,
    name: '20261028_160000_editable_gemini_prompts',
  },
  {
    up: solutionSidebar.up,
    down: solutionSidebar.down,
    name: '20261203_130000_solution_sidebar',
  },
  { up: homeSections.up, down: homeSections.down, name: '20261202_120000_home_sections' },
  { up: videos.up, down: videos.down, name: '20261214_120000_videos' },
  {
    up: linkedinPosts.up,
    down: linkedinPosts.down,
    name: '20261221_120000_linkedin_posts',
  },
]
