import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import to from 'await-to-js'
import { team as teamApi } from '@sk/api'
import type { TeamCommonPinItem, TeamListItem } from '@sk/types'

export const useTeamStore = defineStore('team', () => {
  const commonPinList = ref<TeamCommonPinItem[]>([])
  const loadingPinned = ref(false)

  const pinnedTeams = computed<TeamListItem[]>(() =>
    commonPinList.value.map((item) => item.team),
  )

  const fetchPinnedTeams = async () => {
    loadingPinned.value = true
    const [error, res] = await to(teamApi.getTeamCommonPinList())
    loadingPinned.value = false
    if (!error && res?.data) {
      commonPinList.value = res.data
    }
  }

  const pinTeam = async (teamId: string) => {
    const [error] = await to(teamApi.createTeamCommonPin(teamId))
    if (error) return false
    await fetchPinnedTeams()
    return true
  }

  const unpinTeam = async (teamId: string) => {
    const [error] = await to(teamApi.deleteTeamCommonPin(teamId))
    if (error) return false
    commonPinList.value = commonPinList.value.filter(
      (item) => item.team_id !== teamId,
    )
    return true
  }

  const clearPinnedTeams = () => {
    commonPinList.value = []
  }

  return {
    commonPinList,
    pinnedTeams,
    loadingPinned,
    fetchPinnedTeams,
    pinTeam,
    unpinTeam,
    clearPinnedTeams,
  }
})
