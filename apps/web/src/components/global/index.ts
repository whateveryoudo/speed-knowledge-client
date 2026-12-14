import { type App } from 'vue'
import Empty0 from './empty/Empty0.vue'
import EmptySearch from './empty/EmptySearch.vue'
import SkeletonList from './skeletonList/index.vue'
import FlexSearch from './flexSearch/index.vue'
import NotFound from './notFound/index.vue'
import NoAuthPage from './403notAllow/index.vue'
import SearchInput from './searchInput/index.vue'
export default {
  install(app: App) {
    app.component(Empty0.name!, Empty0)
    app.component(EmptySearch.name!, EmptySearch)
    app.component(SkeletonList.name!, SkeletonList)
    app.component(FlexSearch.name!, FlexSearch)
    app.component(NotFound.name!, NotFound)
    app.component(NoAuthPage.name!, NoAuthPage)
    app.component(SearchInput.name!, SearchInput)
  },
}
export {
  Empty0,
  EmptySearch,
  SkeletonList,
  FlexSearch,
  NotFound,
  NoAuthPage,
  SearchInput,
}