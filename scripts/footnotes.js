'use strict';

const footnote = require('marked-footnote');

hexo.extend.filter.register('marked:use', function(use) {
  use(footnote({ description: '注释', backRefLabel: '返回正文中的引用 {0}' }));
});
