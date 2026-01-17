class BaseRepository {
    constructor(model) {
        this.model = model;
    }

    async create(data) {
        return this.model.create(data);
    }

    async findOne(query) {
        return this.model.findOne(query);
    }

    async findById(id) {
        return this.model.findById(id);
    }

    async findAll(query = {}) {
        return this.model.find(query);
    }

    async update(id, data, options = { new: true }) {
        return this.model.findByIdAndUpdate(id, data, options);
    }
}

module.exports = BaseRepository;
